import {
  BankMovement,
  Collection,
  CollectionHistory,
  ConciliateRequest,
} from "./types"

// ============================================================
// Cliente API - Comunicación frontend ↔ backend
// ============================================================
// Todas las funciones usan el prefijo /api/tasks/
// configurado en NEXT_PUBLIC_API_URL

const API_URL = process.env.NEXT_PUBLIC_API_URL

async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Error desconocido" }))
    throw new Error(error.error || error.detail || `Error ${response.status}`)
  }

  return response.json()
}

/** FLUJO 1: Lista cobros con filtro opcional por mes */
export async function fetchCollections(mes?: string): Promise<Collection[]> {
  const params = mes ? `?mes=${mes}` : ""
  return fetchAPI<Collection[]>(`/api/tasks/collections/${params}`)
}

/** FLUJO 1: Crea un nuevo cobro de arriendo */
export async function createCollection(data: Omit<Collection, "collection_id" | "created_at">): Promise<Collection> {
  return fetchAPI<Collection>("/api/tasks/collections/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

/** FLUJO 2: Lista transferencias bancarias */
export async function fetchBankMovements(): Promise<BankMovement[]> {
  return fetchAPI<BankMovement[]>("/api/tasks/bank-movements/")
}

/** FLUJO 2: Crea una transferencia (monto_disponible = monto automáticamente) */
export async function createBankMovement(data: Omit<BankMovement, "bank_movement_id" | "created_at">): Promise<BankMovement> {
  return fetchAPI<BankMovement>("/api/tasks/bank-movements/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

/** FLUJO 3: Concilia una transferencia con uno o más cobros.
 *  monto_abonado siempre se envía en CLP (frontend convierte UF→CLP) */
export async function conciliate(data: ConciliateRequest): Promise<{ message: string }> {
  return fetchAPI<{ message: string }>("/api/tasks/conciliate/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

/** FLUJO 4: Histórico de cobros con filtros mes y estado */
export async function fetchCollectionHistory(mes?: string, estado?: string): Promise<CollectionHistory[]> {
  const params = new URLSearchParams()
  if (mes) params.set("mes", mes)
  if (estado) params.set("estado", estado)
  const queryString = params.toString()
  return fetchAPI<CollectionHistory[]>(`/api/tasks/collections/history/${queryString ? `?${queryString}` : ""}`)
}
