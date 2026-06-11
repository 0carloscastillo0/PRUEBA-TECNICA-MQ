import {
  BankMovement,
  Collection,
  CollectionHistory,
  ConciliateRequest,
} from "./types"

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

export async function fetchCollections(mes?: string): Promise<Collection[]> {
  const params = mes ? `?mes=${mes}` : ""
  return fetchAPI<Collection[]>(`/api/tasks/collections/${params}`)
}

export async function createCollection(data: Omit<Collection, "collection_id" | "created_at">): Promise<Collection> {
  return fetchAPI<Collection>("/api/tasks/collections/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function fetchBankMovements(): Promise<BankMovement[]> {
  return fetchAPI<BankMovement[]>("/api/tasks/bank-movements/")
}

export async function createBankMovement(data: Omit<BankMovement, "bank_movement_id" | "created_at">): Promise<BankMovement> {
  return fetchAPI<BankMovement>("/api/tasks/bank-movements/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function conciliate(data: ConciliateRequest): Promise<{ message: string }> {
  return fetchAPI<{ message: string }>("/api/tasks/conciliate/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function fetchCollectionHistory(mes?: string, estado?: string): Promise<CollectionHistory[]> {
  const params = new URLSearchParams()
  if (mes) params.set("mes", mes)
  if (estado) params.set("estado", estado)
  const queryString = params.toString()
  return fetchAPI<CollectionHistory[]>(`/api/tasks/collections/history/${queryString ? `?${queryString}` : ""}`)
}
