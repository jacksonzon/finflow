# FinFlow

App mobile de gestão financeira pessoal (Expo/React Native + FastAPI + MongoDB).

## Estrutura

- `backend/` — API FastAPI (auth JWT, transações, categorias, orçamentos, resumo mensal, insights)
- `frontend/` — App Expo Router (splash, auth, dashboard, transações, insights, perfil, premium, configurações)

## Rodando o backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # ajuste MONGO_URL e gere um JWT_SECRET forte
uvicorn server:app --reload --port 8000
```

Requer um MongoDB rodando (local ou Atlas) apontado por `MONGO_URL`.

## Rodando o frontend

```bash
cd frontend
yarn install
cp .env.example .env   # aponte EXPO_PUBLIC_BACKEND_URL para o backend acima
yarn start
```

Abra no Expo Go (celular) ou emulador iOS/Android.

## O que já está pronto

- **Auth**: cadastro, login, logout, recuperação de senha (token retornado em dev, pois não há provedor de e-mail configurado — trocar por envio real de e-mail em produção)
- **Dashboard**: saldo total, receita/despesa do mês, ações rápidas, últimas transações
- **Transações**: listar com filtro por tipo/categoria, adicionar, apagar (segurar para excluir)
- **Categorias**: 10 categorias padrão criadas automaticamente no cadastro
- **Orçamentos**: endpoints prontos (criação de orçamento por categoria/mês ainda não tem tela dedicada — hoje aparece somente na leitura em Insights)
- **Insights**: gráfico de tendência de 6 meses, breakdown por categoria, progresso de orçamento, insight textual (regra simples; grátis vs. premium)
- **Perfil e Settings**: editar nome, alternância de notificações (local, não persistida), logout
- **Premium**: 3 planos (Free/Premium/Pro), troca de plano via API

## Pontos de atenção antes de ir para produção

1. **JWT_SECRET**: gere um valor aleatório forte e nunca versione o `.env` real.
2. **Recuperação de senha**: hoje devolve o token diretamente na resposta (`dev_token`) por não haver envio de e-mail — plugue um provedor (SES, Postmark, etc.) e pare de retornar o token no payload.
3. **CORS**: `allow_origins=["*"]` é conveniente em dev; restrinja para o domínio do app em produção.
4. **Criação de orçamentos**: falta uma tela de UI para `POST /budgets` — os dados existem no backend, só falta o formulário.
5. **Insights de IA**: a versão atual é baseada em regras simples (sem custo/dependência externa). Se quiser IA generativa de verdade, plugue a API da Anthropic/OpenAI no endpoint `/insights/ai` do lado do servidor.
