export interface Collection {
  collection_id: string
  contract_id: number
  mes_cobro: string
  monto_cobro: number
  moneda: "CLP" | "UF"
  created_at: string
}

export interface BankMovement {
  bank_movement_id: string
  fecha: string
  glosa: string
  monto: number
  monto_disponible: number
  created_at: string
}

export interface ConciliationItem {
  collection_id: string
  monto_abonado: number
}

export interface ConciliateRequest {
  bank_movement_id: string
  conciliations: ConciliationItem[]
}

export interface Conciliation {
  id: string
  bank_movement: {
    bank_movement_id: string
    fecha: string
    glosa: string
    monto: number
  }
  collection: Collection
  monto_abonado: number
  created_at: string
}

export interface CollectionHistory extends Collection {
  conciliations: Conciliation[]
  total_abonado: number
  saldo_pendiente: number
  estado: "PAGADO" | "PENDIENTE"
}
