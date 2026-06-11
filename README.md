# Entrega de Prueba Técnica Fullstack

Stack: Django + DRF + PostgreSQL + Docker + Next.js

## Objetivo

Construir un módulo de conciliación de pagos de arriendo con flujo completo:

```txt
Frontend (Next.js) -> API (Django) -> PostgreSQL -> Frontend
```

## Requisitos previos

- Docker Desktop
- Python 3.11+
- Node.js 20+
- Yarn
- PDM

## Descargar proyecto

### 1) Clonar repositorio
```bash
git clone https://github.com/0carloscastillo0/PRUEBA-TECNICA-MQ.git
```

### 2) Acceso al repositorio
```bash
cd PRUEBA-TECNICA-MQ
```

## Setup

### 1) Base de datos

```bash
docker compose --file "docker-compose.yml" up -d
```

### 2) Backend

```bash
cd backend
cp .env.example .env
pdm install
pdm migrate
pdm dev
```

Backend: `http://localhost:8000`

### 3) Frontend

```bash
cd frontend
cp .env.example .env.local
yarn install
yarn dev
```

Frontend: `http://localhost:3000/tasks`


## Lista de funcionalidades implementadas y pendientes

### 1) Implementadas

| Categoría | Funcionalidad |
|-----------|---------------|
| **Backend - Modelos** | Modelo `Collection` con UUID |
| **Backend - Modelos** | Modelo `BankMovement` con UUID |
| **Backend - Modelos** | Campo `monto_disponible` en `BankMovement` |
| **Backend - Modelos** | Modelo `Conciliation` (tabla intermedia many-to-many) |
| **Backend - API** | CRUD de Collections (listar y crear) |
| **Backend - API** | CRUD de BankMovements (listar y crear) |
| **Backend - API** | Conciliación: asociar un BankMovement a uno o más Collection |
| **Backend - API** | Histórico de cobros con detalle de pagos |
| **Backend - Lógica** | Conversión UF fija a $40.000 CLP |
| **Backend - Lógica** | Conversión UF→CLP automática al conciliar |
| **Backend - Lógica** | Validación de saldo pendiente antes de conciliar |
| **Backend - Lógica** | Manejo de sobrepagos (saldo a favor) |
| **Frontend** | Formulario crear Collection |
| **Frontend** | Formulario crear BankMovement |
| **Frontend** | Lista de transferencias |
| **Frontend** | Lista de cobros |
| **Frontend** | Panel de conciliación con selector de transferencias y cobros |
| **Frontend** | Filtro de movimientos por monto disponible en conciliación |
| **Frontend** | Histórico de cobros con filtros (mes, estado) y detalle expandible |
| **Frontend** | Loading states y manejo de errores |
| **Frontend** | Uso de `NEXT_PUBLIC_API_URL` en todos los fetch |
| **Frontend** | Estilos con `styled-components` |
| **Frontend** | TypeScript sin `any` |

### 2) Pendientes / Mejoras

| Categoría | Funcionalidad | Prioridad |
|-----------|---------------|-----------|
| **Backend** | Tests unitarios y de integración | Alta |
| **Backend** | Paginación en endpoints de listado | Media |
| **Backend** | Autenticación y autorización | Alta |
| **Frontend** | Paginación en listas | Media |
| **Frontend** | Editar y eliminar movimientos/cobros | Media |
| **Frontend** | Confirmación antes de conciliar | Baja |
| **Frontend** | Exportar histórico a CSV/PDF | Baja |
| **Frontend** | Dashboard con métricas resumen | Baja |
| **Infraestructura** | CI/CD pipeline | Alta |
| **Infraestructura** | Variables de entorno para producción | Alta |

---

## Flujo de datos end-to-end

### 1) Flujo de creación de un cobro (Collection)

```
1. Usuario completa formulario en Frontend (/tasks → pestaña "Cobros")
2. Frontend envía POST a http://localhost:8000/api/tasks/collections/
3. Django recibe request → CollectionSerializer valida datos
4. Se crea registro en PostgreSQL (tabla tasks_collection)
5. Respuesta 201 con datos del cobro creado
6. Frontend actualiza lista de cobros en pantalla
```

### 2) Flujo de creación de una transferencia (BankMovement)

```
1. Usuario completa formulario en Frontend (/tasks → pestaña "Movimientos")
2. Frontend envía POST a http://localhost:8000/api/tasks/bank-movements/
3. Django recibe request → BankMovementSerializer valida datos
4. Se crea registro en PostgreSQL (tabla tasks_bankmovement)
5. Se establece monto_disponible = monto (monto total de la transferencia)
6. Respuesta 201 con datos de la transferencia creada
7. Frontend actualiza lista de transferencias en pantalla
```

### 3) Flujo de conciliación

```
1. Usuario selecciona pestaña "Conciliación" en Frontend
2. Frontend carga transferencias (GET /api/tasks/bank-movements/)
3. Frontend carga cobros disponibles (GET /api/tasks/collections/)
4. Usuario selecciona transferencia y marca cobros con montos a abonar
   (para cobros en UF, el monto se ingresa en UF y se convierte a CLP
   automáticamente usando la UF fija de $40.000)
5. Frontend envía POST a http://localhost:8000/api/tasks/conciliate/
   {
     "bank_movement_id": "uuid-movimiento",
     "conciliations": [
       { "collection_id": "uuid-cobro-1", "monto_abonado": 50000 },
       { "collection_id": "uuid-cobro-2", "monto_abonado": 30000 }
     ]
   }
   Nota: monto_abonado siempre está en CLP, incluso para cobros en UF
6. Django valida:
   - Que la transferencia exista
   - Que las colecciones existan
   - Que el total abonado no exceda el saldo de la transferencia
   - Que el monto abonado por cobro no exceda el saldo pendiente
7. Se crean registros en tabla tasks_conciliation (transacción atómica)
8. Se descuenta el total conciliado del monto_disponible del BankMovement
9. Respuesta 201 con mensaje de éxito
10. Frontend recarga transferencias y cobros actualizados
```

### 4) Flujo de consulta de histórico

```
1. Usuario selecciona pestaña "Histórico"
2. Frontend envía GET a http://localhost:8000/api/tasks/collections/history/
   (opcionalmente con parámetros ?mes=2026-06&estado=PAGADO)
3. Django consulta collections con sus conciliaciones relacionadas
4. Para cada collection se calcula:
   - total_abonado: suma de monto_abonado de sus conciliaciones
     (para cobros en UF, se divide entre 40.000 para mostrar en UF)
   - saldo_pendiente: monto_cobro - total_abonado
     (ambos valores en la moneda del cobro)
   - estado: PAGADO o PENDIENTE
5. Respuesta JSON con lista de cobros y su estado
6. Frontend renderiza lista expandible con detalle de pagos
   (para cobros en UF, muestra montos en UF con conversión CLP→UF)
```

---

## Supuestos y preguntas para el equipo de producto

### 1) Supuestos tomados

| # | Supuesto | Justificación |
|---|----------|---------------|
| 1 | Se agregó modelo `Conciliation` como tabla intermedia explícita | Facilita el cálculo de saldos y el histórico de pagos |
| 2 | La UF fija de conversión es $40.000 CLP | Definido en las reglas de negocio del README |
| 3 | Los IDs primarios de `Collection` y `BankMovement` son UUID; `contract_id` es integer unique | UUID para PKs, integer para contract_id (identificador de negocio) |
| 4 | Los sobrepagos se manejan como saldo a favor (no se rechazan) | Definido en las reglas de negocio |
| 5 | `monto_disponible` en `BankMovement` se decrementa al conciliar | Permite controlar cuánto saldo queda disponible en una transferencia |
| 6 | `monto_abonado` siempre se almacena en CLP, incluso para cobros en UF | Facilita comparaciones y descuentos contra BankMovement (que es siempre CLP) |
| 7 | La conciliación permite pagos parciales | Especificado en los requisitos del backend |
| 8 | El histórico muestra el estado PAGADO/PENDIENTE basado en saldo | Interpretación para hacer más útil la información |
| 9 | No se requiere autenticación para esta prueba | El setup base no incluye autenticación y el alcance es demostrativo |

### 2) Preguntas para el equipo de producto

1. ¿La UF siempre será fija o deberá obtenerse desde una fuente externa (API) según la fecha del cobro o de la transferencia?

2. ¿La conversión debe realizarse utilizando la UF del mes del cobro, de la fecha de pago o de la fecha de conciliación?
Ejemplo: Si se hace un Cobro en el mes de Abril, y el pago de transferencia en el mes de Junio, ¿Qué UF se utiliza?, ¿El mes de Abril o el mes de Junio?

3. ¿El saldo a favor queda asociado a la transferencia o al contrato?
Ejemplo: Si se transfiere 100.000 a un cobro de 80.000 (Contrato), y queda un saldo de 20.000, ¿Ese saldo pertenece a la Transferencia o al Contrato?

4. ¿Se puede revertir o modificar una conciliación ya realizada?
Ejemplo: Si el operador asigna 50.000 al cobro equivocado, ¿Qué ocurre después?, ¿Se edita, elimina o reversa (rollback) el cobro?

5. ¿Las conciliaciones debe quedar auditadas?
Por ejemplo, en registrar quién realizó la conciliación, con la Fecha, el Monto y las Modificaciones posteriores.

6. ¿Qué estados funcionales debe tener un cobro? Ya que actualmente solo se distingue el estado Pendiente y Pagado, pero, ¿Podrían existir estados como Parcialmente Pagado, Anulado o Vencido?

7. ¿Existen transferencia duplicada o reversadas que deban gestionarse? Actualmente el sistema agrega una UUID a cada transferencia única, pero, ¿Es posible que existan transferencia con la misma información en sus demas campos pero con distinta UUID?

8. ¿Existen roles en el sistema?. Por ejemplo: Operador, Supervidor, Administrador.
