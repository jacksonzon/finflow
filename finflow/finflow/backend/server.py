from fastapi import FastAPI, APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os, uuid, secrets, logging
from hashlib import sha256
from pathlib import Path
from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Literal
from datetime import datetime, timedelta, timezone
import bcrypt
import jwt
from contextlib import asynccontextmanager

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ISSUER = os.environ.get("JWT_ISSUER", "finflow-api")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]
bearer = HTTPBearer(auto_error=False)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("finflow")


# ---------- Utilities ----------
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


def pwd_hash(p: str) -> str:
    b = p.encode("utf-8")[:72]
    return bcrypt.hashpw(b, bcrypt.gensalt(rounds=12)).decode()


def pwd_verify(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode("utf-8")[:72], h.encode())
    except Exception:
        return False


def make_token(uid: str) -> str:
    now = now_utc()
    return jwt.encode(
        {
            "sub": uid,
            "iss": JWT_ISSUER,
            "iat": now,
            "exp": now + timedelta(days=30),
            "jti": secrets.token_urlsafe(12),
        },
        JWT_SECRET,
        algorithm="HS256",
    )


async def current_user(cred: Optional[HTTPAuthorizationCredentials] = Depends(bearer)):
    if cred is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing token")
    try:
        p = jwt.decode(cred.credentials, JWT_SECRET, algorithms=["HS256"], issuer=JWT_ISSUER)
        uid = p["sub"]
    except Exception:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token")
    u = await db.users.find_one({"id": uid}, {"_id": 0, "password_hash": 0})
    if not u:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User not found")
    return u


# ---------- Models ----------
class SignupInput(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    plan: str = "free"
    created_at: str


class AuthOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ResetRequestIn(BaseModel):
    email: EmailStr


class ResetConfirmIn(BaseModel):
    token: str
    password: str = Field(min_length=6, max_length=128)


class ProfilePatch(BaseModel):
    name: Optional[str] = Field(default=None, max_length=80)


class CategoryIn(BaseModel):
    name: str
    icon: str = "pricetag-outline"
    color: str = "#2E4E3F"
    type: Literal["income", "expense"] = "expense"


class CategoryOut(CategoryIn):
    id: str


class TransactionIn(BaseModel):
    amount: float = Field(gt=0)
    type: Literal["income", "expense"]
    category_id: str
    note: Optional[str] = None
    date: Optional[str] = None  # ISO string; defaults to now


class TransactionOut(BaseModel):
    id: str
    amount: float
    type: str
    category_id: str
    category_name: Optional[str] = None
    category_icon: Optional[str] = None
    category_color: Optional[str] = None
    note: Optional[str] = None
    date: str


class BudgetIn(BaseModel):
    category_id: str
    amount: float = Field(gt=0)
    month: str  # "YYYY-MM"


class BudgetOut(BaseModel):
    id: str
    category_id: str
    category_name: Optional[str] = None
    amount: float
    month: str
    spent: float = 0.0


class UpgradeIn(BaseModel):
    plan: Literal["free", "premium", "pro"]


# ---------- Seed data ----------
DEFAULT_CATEGORIES = [
    {"name": "Salary", "icon": "cash-outline", "color": "#34C759", "type": "income"},
    {"name": "Freelance", "icon": "briefcase-outline", "color": "#2E4E3F", "type": "income"},
    {"name": "Gifts", "icon": "gift-outline", "color": "#FF9500", "type": "income"},
    {"name": "Food", "icon": "restaurant-outline", "color": "#FF9500", "type": "expense"},
    {"name": "Transport", "icon": "car-outline", "color": "#2E4E3F", "type": "expense"},
    {"name": "Shopping", "icon": "bag-handle-outline", "color": "#FF3B30", "type": "expense"},
    {"name": "Bills", "icon": "receipt-outline", "color": "#111111", "type": "expense"},
    {"name": "Health", "icon": "medkit-outline", "color": "#34C759", "type": "expense"},
    {"name": "Entertainment", "icon": "film-outline", "color": "#2E4E3F", "type": "expense"},
    {"name": "Other", "icon": "ellipsis-horizontal", "color": "#8E8E93", "type": "expense"},
]


async def seed_categories(user_id: str):
    for c in DEFAULT_CATEGORIES:
        await db.categories.insert_one({"id": str(uuid.uuid4()), "user_id": user_id, **c})


@asynccontextmanager
async def lifespan(app: FastAPI):
    await db.users.create_index("email", unique=True)
    await db.transactions.create_index([("user_id", 1), ("date", -1)])
    await db.categories.create_index([("user_id", 1)])
    await db.budgets.create_index([("user_id", 1), ("month", 1)])
    logger.info("FinFlow API started")
    yield
    client.close()


app = FastAPI(title="FinFlow API", lifespan=lifespan)
api = APIRouter(prefix="/api")


# ---------- Root ----------
@api.get("/")
async def root():
    return {"service": "FinFlow API", "status": "ok"}


# ---------- Auth ----------
@api.post("/auth/signup", response_model=AuthOut)
async def signup(x: SignupInput):
    email = x.email.lower().strip()
    exists = await db.users.find_one({"email": email})
    if exists:
        raise HTTPException(409, "Email already registered")
    uid = str(uuid.uuid4())
    now = now_utc()
    doc = {
        "id": uid,
        "name": x.name.strip(),
        "email": email,
        "password_hash": pwd_hash(x.password),
        "plan": "free",
        "created_at": iso(now),
    }
    await db.users.insert_one(doc)
    await seed_categories(uid)
    return AuthOut(
        access_token=make_token(uid),
        user=UserOut(id=uid, name=doc["name"], email=email, plan="free", created_at=doc["created_at"]),
    )


@api.post("/auth/login", response_model=AuthOut)
async def login(x: LoginInput):
    u = await db.users.find_one({"email": x.email.lower().strip()})
    if not u or not pwd_verify(x.password, u["password_hash"]):
        raise HTTPException(401, "Incorrect email or password")
    return AuthOut(
        access_token=make_token(u["id"]),
        user=UserOut(id=u["id"], name=u["name"], email=u["email"], plan=u.get("plan", "free"), created_at=u["created_at"]),
    )


@api.post("/auth/logout")
async def logout(_: dict = Depends(current_user)):
    return {"ok": True}


@api.post("/auth/password-reset/request")
async def reset_request(x: ResetRequestIn):
    u = await db.users.find_one({"email": x.email.lower().strip()})
    if u:
        raw = secrets.token_urlsafe(24)
        await db.password_resets.insert_one(
            {
                "id": str(uuid.uuid4()),
                "user_id": u["id"],
                "token_hash": sha256(raw.encode()).hexdigest(),
                "expires_at": iso(now_utc() + timedelta(minutes=30)),
                "used": False,
            }
        )
        # v1: token returned directly for dev/demo purposes (no email provider configured).
        return {"message": "Reset instructions sent.", "dev_token": raw}
    return {"message": "Reset instructions sent."}


@api.post("/auth/password-reset/confirm")
async def reset_confirm(x: ResetConfirmIn):
    h = sha256(x.token.encode()).hexdigest()
    r = await db.password_resets.find_one({"token_hash": h, "used": False})
    if not r or r["expires_at"] < iso(now_utc()):
        raise HTTPException(400, "Invalid or expired token")
    await db.users.update_one({"id": r["user_id"]}, {"$set": {"password_hash": pwd_hash(x.password)}})
    await db.password_resets.update_one({"id": r["id"]}, {"$set": {"used": True}})
    return {"ok": True}


# ---------- Users ----------
@api.get("/users/me", response_model=UserOut)
async def me(u: dict = Depends(current_user)):
    return UserOut(id=u["id"], name=u["name"], email=u["email"], plan=u.get("plan", "free"), created_at=u["created_at"])


@api.patch("/users/me", response_model=UserOut)
async def update_me(x: ProfilePatch, u: dict = Depends(current_user)):
    upd = {k: v for k, v in x.dict(exclude_none=True).items()}
    if upd:
        await db.users.update_one({"id": u["id"]}, {"$set": upd})
        u.update(upd)
    return UserOut(id=u["id"], name=u["name"], email=u["email"], plan=u.get("plan", "free"), created_at=u["created_at"])


@api.post("/users/me/upgrade")
async def upgrade_plan(x: UpgradeIn, u: dict = Depends(current_user)):
    await db.users.update_one({"id": u["id"]}, {"$set": {"plan": x.plan}})
    return {"ok": True, "plan": x.plan}


# ---------- Categories ----------
@api.get("/categories", response_model=List[CategoryOut])
async def list_categories(u: dict = Depends(current_user)):
    docs = await db.categories.find({"user_id": u["id"]}, {"_id": 0, "user_id": 0}).to_list(500)
    return docs


@api.post("/categories", response_model=CategoryOut)
async def create_category(x: CategoryIn, u: dict = Depends(current_user)):
    cid = str(uuid.uuid4())
    doc = {"id": cid, "user_id": u["id"], **x.dict()}
    await db.categories.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "user_id"}


@api.delete("/categories/{cid}")
async def delete_category(cid: str, u: dict = Depends(current_user)):
    await db.categories.delete_one({"id": cid, "user_id": u["id"]})
    return {"ok": True}


# ---------- Transactions ----------
async def enrich_tx(tx: dict) -> dict:
    cat = await db.categories.find_one({"id": tx["category_id"]}, {"_id": 0})
    return {
        "id": tx["id"],
        "amount": tx["amount"],
        "type": tx["type"],
        "category_id": tx["category_id"],
        "category_name": cat["name"] if cat else None,
        "category_icon": cat["icon"] if cat else None,
        "category_color": cat["color"] if cat else None,
        "note": tx.get("note"),
        "date": tx["date"],
    }


@api.get("/transactions", response_model=List[TransactionOut])
async def list_transactions(
    u: dict = Depends(current_user),
    limit: int = 100,
    category_id: Optional[str] = None,
    type: Optional[str] = None,
    month: Optional[str] = None,  # YYYY-MM
):
    q: dict = {"user_id": u["id"]}
    if category_id:
        q["category_id"] = category_id
    if type in ("income", "expense"):
        q["type"] = type
    if month:
        q["date"] = {"$regex": f"^{month}"}
    docs = await db.transactions.find(q, {"_id": 0}).sort("date", -1).to_list(limit)
    return [await enrich_tx(t) for t in docs]


@api.post("/transactions", response_model=TransactionOut)
async def create_transaction(x: TransactionIn, u: dict = Depends(current_user)):
    cat = await db.categories.find_one({"id": x.category_id, "user_id": u["id"]})
    if not cat:
        raise HTTPException(400, "Invalid category")
    tid = str(uuid.uuid4())
    doc = {
        "id": tid,
        "user_id": u["id"],
        "amount": float(x.amount),
        "type": x.type,
        "category_id": x.category_id,
        "note": x.note,
        "date": x.date or iso(now_utc()),
    }
    await db.transactions.insert_one(doc)
    return await enrich_tx(doc)


@api.delete("/transactions/{tid}")
async def delete_transaction(tid: str, u: dict = Depends(current_user)):
    r = await db.transactions.delete_one({"id": tid, "user_id": u["id"]})
    if r.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}


# ---------- Budgets ----------
@api.get("/budgets", response_model=List[BudgetOut])
async def list_budgets(u: dict = Depends(current_user), month: Optional[str] = None):
    q: dict = {"user_id": u["id"]}
    if month:
        q["month"] = month
    docs = await db.budgets.find(q, {"_id": 0, "user_id": 0}).to_list(200)
    out = []
    for b in docs:
        pipe = [
            {"$match": {"user_id": u["id"], "category_id": b["category_id"], "type": "expense", "date": {"$regex": f"^{b['month']}"}}},
            {"$group": {"_id": None, "s": {"$sum": "$amount"}}},
        ]
        agg = await db.transactions.aggregate(pipe).to_list(1)
        spent = float(agg[0]["s"]) if agg else 0.0
        cat = await db.categories.find_one({"id": b["category_id"]}, {"_id": 0})
        out.append(
            {
                "id": b["id"],
                "category_id": b["category_id"],
                "category_name": cat["name"] if cat else None,
                "amount": b["amount"],
                "month": b["month"],
                "spent": spent,
            }
        )
    return out


@api.post("/budgets", response_model=BudgetOut)
async def create_budget(x: BudgetIn, u: dict = Depends(current_user)):
    bid = str(uuid.uuid4())
    doc = {"id": bid, "user_id": u["id"], **x.dict()}
    await db.budgets.insert_one(doc)
    cat = await db.categories.find_one({"id": x.category_id}, {"_id": 0})
    return {
        "id": bid,
        "category_id": x.category_id,
        "category_name": cat["name"] if cat else None,
        "amount": x.amount,
        "month": x.month,
        "spent": 0.0,
    }


@api.delete("/budgets/{bid}")
async def delete_budget(bid: str, u: dict = Depends(current_user)):
    await db.budgets.delete_one({"id": bid, "user_id": u["id"]})
    return {"ok": True}


# ---------- Dashboard summary ----------
@api.get("/summary")
async def summary(u: dict = Depends(current_user), month: Optional[str] = None):
    m = month or now_utc().strftime("%Y-%m")
    pipe = [
        {"$match": {"user_id": u["id"], "date": {"$regex": f"^{m}"}}},
        {"$group": {"_id": "$type", "total": {"$sum": "$amount"}}},
    ]
    agg = await db.transactions.aggregate(pipe).to_list(10)
    inc = 0.0
    exp = 0.0
    for r in agg:
        if r["_id"] == "income":
            inc = float(r["total"])
        elif r["_id"] == "expense":
            exp = float(r["total"])

    pipe_all = [
        {"$match": {"user_id": u["id"]}},
        {"$group": {"_id": "$type", "total": {"$sum": "$amount"}}},
    ]
    agg_all = await db.transactions.aggregate(pipe_all).to_list(10)
    inc_all = sum(float(r["total"]) for r in agg_all if r["_id"] == "income")
    exp_all = sum(float(r["total"]) for r in agg_all if r["_id"] == "expense")

    pipe_cat = [
        {"$match": {"user_id": u["id"], "type": "expense", "date": {"$regex": f"^{m}"}}},
        {"$group": {"_id": "$category_id", "total": {"$sum": "$amount"}}},
        {"$sort": {"total": -1}},
    ]
    cats = await db.transactions.aggregate(pipe_cat).to_list(20)
    breakdown = []
    for c in cats:
        cat = await db.categories.find_one({"id": c["_id"]}, {"_id": 0})
        if cat:
            breakdown.append({"category_id": c["_id"], "name": cat["name"], "color": cat["color"], "total": float(c["total"])})

    trend = []
    base = now_utc().replace(day=1)
    for i in range(5, -1, -1):
        y = base.year
        mo = base.month - i
        while mo <= 0:
            mo += 12
            y -= 1
        key = f"{y:04d}-{mo:02d}"
        pipe_t = [
            {"$match": {"user_id": u["id"], "date": {"$regex": f"^{key}"}}},
            {"$group": {"_id": "$type", "total": {"$sum": "$amount"}}},
        ]
        agg_t = await db.transactions.aggregate(pipe_t).to_list(10)
        ti = sum(float(r["total"]) for r in agg_t if r["_id"] == "income")
        te = sum(float(r["total"]) for r in agg_t if r["_id"] == "expense")
        trend.append({"month": key, "income": ti, "expense": te, "net": ti - te})

    return {
        "month": m,
        "income": inc,
        "expense": exp,
        "net": inc - exp,
        "balance": inc_all - exp_all,
        "category_breakdown": breakdown,
        "trend": trend,
    }


# ---------- Insights (rule-based; upgradeable to LLM later) ----------
@api.get("/insights/ai")
async def ai_insights(u: dict = Depends(current_user)):
    month = now_utc().strftime("%Y-%m")
    s = await summary(u=u, month=month)
    if u.get("plan", "free") == "free":
        exp, inc = s["expense"], s["income"]
        if inc == 0 and exp == 0:
            msg = "Start logging transactions to unlock personalized insights."
        elif s["net"] >= 0:
            pct = (s["net"] / inc) * 100 if inc else 0
            msg = f"You're saving {pct:.0f}% of your income this month. Upgrade to Premium for AI-personalized recommendations."
        else:
            msg = "You're spending more than you earn this month. Upgrade to Premium to get tailored savings tips."
        return {"insight": msg, "premium": False}

    top = s["category_breakdown"][:3]
    if not top:
        msg = "No expenses logged yet this month — add a few transactions to get a tailored breakdown."
    else:
        leader = top[0]
        share = (leader["total"] / s["expense"] * 100) if s["expense"] else 0
        msg = (
            f"{leader['name']} is your biggest expense this month at {share:.0f}% of spending "
            f"(${leader['total']:.0f}). Your net position is ${s['net']:.0f} — "
            f"{'keep it up' if s['net'] >= 0 else 'consider trimming ' + leader['name'].lower() + ' spend'}."
        )
    return {"insight": msg, "premium": True}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
