# Cocos Capital - Backend Challenge

Backend para un sistema de trading de activos financieros. Está hecho con NestJS y usa arquitectura hexagonal para mantener el código limpio y testeabile.

## Arquitectura

Implementé arquitectura hexagonal (puertos y adaptadores) de forma pragmática. La idea es separar bien las responsabilidades:

```
src/
├── domain/                    # Núcleo del negocio (sin dependencias externas)
│   ├── entities/             # Entidades de dominio (Order, Instrument, Portfolio)
│   ├── enums/                # Enums del dominio (OrderSide, OrderType, OrderStatus)
│   ├── ports/                # Interfaces (contratos) para infraestructura
│   ├── services/             # Lógica de negocio pura
│   └── exceptions/           # Excepciones de dominio
│
├── application/              # Casos de uso y orquestación
│   ├── use-cases/            # Casos de uso (CreateOrder, GetPortfolio, Search)
│   ├── commands/             # Commands internos
│   └── dto/                  # DTOs de aplicación
│
└── infrastructure/           # Detalles técnicos e implementaciones
    ├── adapters/             # Implementaciones de ports (Repositories)
    ├── database/             # Prisma y configuración DB
    └── http/                 # Controllers, DTOs HTTP, Filters
```

La capa de dominio no sabe nada de NestJS, Prisma o HTTP. Eso hace que sea fácil testear la lógica sin levantar la app completa.

---

## Base de datos

- **users**: `id`, `email`, `accountNumber`
- **instruments**: `id`, `ticker`, `name`, `type`
- **orders**: `id`, `instrumentId`, `userId`, `side`, `size`, `price`, `type`, `status`, `datetime`
- **marketdata**: `id`, `instrumentId`, `high`, `low`, `open`, `close`, `previousClose`, `datetime`

Las órdenes pueden tener estos estados:

| Status     | Descripción                                    |
|------------|------------------------------------------------|
| `NEW`      | Orden LIMIT enviada, pendiente de ejecución   |
| `FILLED`   | Orden ejecutada                                |
| `REJECTED` | Orden rechazada (fondos/acciones insuficientes)|
| `CANCELLED`| Orden cancelada por el usuario                 |

---

## API

### Crear usuario
```http
POST /users
```

**Request:**
```json
{
  "email": "usuario@example.com"
}
```

**Respuesta:**
```json
{
  "id": 5,
  "email": "usuario@example.com",
  "accountNumber": "10005"
}
```

### Portfolio del usuario
```http
GET /portfolio/:userId
```

**Respuesta:**
```json
{
  "totalValue": 125000.50,
  "availableCash": 50000.00,
  "positions": [
    {
      "ticker": "YPFD",
      "name": "YPF S.A.",
      "quantity": 100,
      "marketValue": 75000.50,
      "dailyReturn": 2.5
    }
  ]
}
```

### Buscar instrumentos
```http
GET /instruments/search?search=YPF
```

**Respuesta:**
```json
[
  {
    "id": 1,
    "ticker": "YPFD",
    "name": "YPF S.A.",
    "type": "ACCION"
  }
]
```

### Enviar orden
```http
POST /orders
Content-Type: application/json

{
  "userId": 1,
  "instrumentId": 1,
  "side": "BUY",
  "type": "MARKET",
  "quantity": 10
}
```

**Parámetros:**

| Campo          | Tipo   | Obligatorio | Descripción                          |
|----------------|--------|-------------|--------------------------------------|
| `userId`       | number | Sí          | ID del usuario                       |
| `instrumentId` | number | Sí          | ID del instrumento                   |
| `side`         | enum   | Sí          | `BUY`, `SELL`, `CASH_IN`, `CASH_OUT`|
| `type`         | enum   | Sí          | `MARKET` o `LIMIT`                   |
| `quantity`     | number | Condicional | Cantidad exacta de acciones          |
| `amount`       | number | Condicional | Monto en pesos (calcula quantity)    |
| `price`        | number | Condicional | Requerido solo para órdenes `LIMIT`  |

**Nota:** No se puede enviar `quantity` y `amount` al mismo tiempo.

**Respuesta exitosa:**
```json
{
  "id": 123,
  "instrumentId": 1,
  "side": "BUY",
  "size": 10,
  "price": 750.50,
  "type": "MARKET",
  "status": "FILLED",
  "datetime": "2026-01-18T10:30:00Z"
}
```

**Si algo falla:**
```json
{
  "statusCode": 400,
  "message": "Fondos insuficientes. Requerido: $7500, Disponible: $5000",
  "error": "InsufficientFundsException"
}
```

---

## Cómo funciona

### Órdenes de mercado (MARKET)
- Se ejecutan **inmediatamente**
- Usan el último precio disponible (`marketdata.close`)
- El estado queda como `FILLED`

### Órdenes límite (LIMIT)
- Requieren especificar `price`
- El estado inicial es `NEW`
- No se ejecutan automáticamente (por ahora solo es una simulación)

### Validaciones

Cuando alguien quiere **comprar**:
```
totalCost = quantity × price
if (totalCost > availableCash) → REJECTED
```

Cuando alguien quiere **vender**:
```
if (quantity > availableStocks) → REJECTED
```

### El portfolio se calcula en tiempo real

No guardamos el portfolio en la base de datos. Se calcula on-the-fly a partir de las órdenes ejecutadas (`FILLED`):

```typescript
availableCash = CASH_IN - CASH_OUT - (BUY × price) + (SELL × price)
quantity = Σ BUY - Σ SELL
marketValue = quantity × close
dailyReturn = ((close - previousClose) / previousClose) × 100
```

---

## Setup

**Necesitas:**
- Node.js >= 18
- npm >= 9

**Pasos:**

1. Instalar dependencias:
```bash
npm install
```

2. Configurar variables de entorno (archivo `.env`):
```env
DATABASE_URL="postgresql://neondb_owner:npg_oDm5XTdQ7Ntu@ep-weathered-brook-a5u88axy-pooler.us-east-2.aws.neon.tech:5432/neondb?sslmode=require"
PORT=3000
```

3. Generar cliente de Prisma:
```bash
npm run prisma:generate
```

4. Levantar el servidor:
```bash
npm run start:dev
```

Ya debería estar corriendo en `http://localhost:3000`

**Para correr tests:**
```bash
npm test
```

**Para producción:**
```bash
npm run build
npm run start:prod
```

---

## Tests

Los tests están enfocados principalmente en los use cases y servicios de dominio. No necesitan base de datos ni levantar el servidor HTTP.

```bash
npm test
```

Algunos de los escenarios testeados:
- MARKET BUY con fondos suficientes → FILLED
- MARKET BUY con fondos insuficientes → REJECTED
- MARKET SELL con acciones suficientes → FILLED
- MARKET SELL con acciones insuficientes → REJECTED
- LIMIT con validaciones correctas → NEW
- LIMIT con fondos insuficientes → REJECTED
- Cálculo de quantity desde amount (sin permitir fracciones)
- Validaciones de portfolio
- Excepciones de dominio

---

## Decisiones que tomé

### Portfolio derivado
El portfolio se calcula en tiempo real desde las órdenes `FILLED`. Elegí esto porque:
- Hay una sola fuente de verdad (la tabla `orders`)
- Tenés todo el historial de movimientos
- No hay que andar sincronizando estados

### Arquitectura hexagonal
Permite testear la lógica de negocio sin infraestructura:
- Los servicios de dominio son funciones puras (sin decoradores de NestJS)
- Los ports definen qué necesito, los adapters lo implementan
- Los use cases orquestan todo

### Validaciones en el dominio
Las validaciones de negocio (fondos, acciones) están en `OrderValidationService`, no en los controllers.

### Manejo de errores
Excepciones de dominio se capturan en `DomainExceptionFilter` y se mapean a códigos HTTP.

### Órdenes rechazadas
Aunque fallen validaciones, las órdenes `REJECTED` se guardan igual para tener historial completo.

---

## Stack

- **NestJS** 10.x
- **TypeScript** 5.x
- **Prisma** 5.x (ORM)
- **PostgreSQL** (uso Neon para el hosting)
- **Jest** (testing)
- **class-validator**

---

## Algunas aclaraciones

1. **Usuario existe**: No valido si el `userId` existe en los requests
2. **Instrumento existe**: Asumo que los `instrumentId` son válidos
3. **Mercado cerrado**: No hay matching automático de órdenes LIMIT
4. **Todo es en pesos**: La moneda base siempre es ARS
5. **Market data disponible**: Siempre hay datos de precios
6. **Sin autenticación**: Según las consignas no hacía falta

---
