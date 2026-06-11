"use client"

import { useCallback, useEffect, useState } from "react"
import styled from "styled-components"

import { fetchCollectionHistory } from "@/lib/api"
import { CollectionHistory } from "@/lib/types"

// ============================================================
// FLUJO 4: Histórico de Cobros
// ============================================================
// Muestra lista de cobros con su estado de pago.
//
// Funcionalidades:
// - Filtros por mes y estado (PENDIENTE/PAGADO)
// - Cada item es expandible para ver detalle de pagos
// - Para cobros UF: muestra montos en UF
//   (el backend retorna CLP, el frontend divide entre 40000)
// - Badges de estado: PAGADO (verde) / PENDIENTE (amarillo)

const Container = styled.div`
  padding: 1.5rem;
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
`

const Title = styled.h3`
  margin: 0 0 1rem;
  font-size: 1.1rem;
`

const Filters = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
`

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`

const Label = styled.label`
  font-weight: 600;
  font-size: 0.75rem;
  color: #6b7280;
`

const Input = styled.input`
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.875rem;
  outline: none;

  &:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
  }
`

const Select = styled.select`
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.875rem;
  outline: none;
  background: #ffffff;

  &:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
  }
`

const HistoryItem = styled.div`
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  margin-bottom: 1rem;
  overflow: hidden;
`

const HistoryHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background: #f9fafb;
  cursor: pointer;

  &:hover {
    background: #f3f4f6;
  }
`

const HistoryInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
`

const HistoryContract = styled.span`
  font-weight: 600;
  font-size: 0.875rem;
`

const HistoryDetail = styled.span`
  font-size: 0.75rem;
  color: #6b7280;
`

const StatusBadge = styled.span<{ $estado: string }>`
  display: inline-block;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  background: ${(props) => (props.$estado === "PAGADO" ? "#dcfce7" : "#fef3c7")};
  color: ${(props) => (props.$estado === "PAGADO" ? "#166534" : "#92400e")};
`

const HistoryBody = styled.div`
  padding: 1rem;
  border-top: 1px solid #e5e7eb;
`

const PaymentItem = styled.div`
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  border-bottom: 1px solid #f3f4f6;
  font-size: 0.875rem;

  &:last-child {
    border-bottom: none;
  }
`

const EmptyMessage = styled.p`
  color: #6b7280;
  text-align: center;
  padding: 2rem;
`

export default function HistoryView(): JSX.Element {
  const [history, setHistory] = useState<CollectionHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mes, setMes] = useState("")
  const [estado, setEstado] = useState("")
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const loadHistory = useCallback(async (): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchCollectionHistory(mes || undefined, estado || undefined)
      setHistory(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar histórico")
    } finally {
      setLoading(false)
    }
  }, [mes, estado])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const toggleExpand = (id: string): void => {
    setExpandedId(expandedId === id ? null : id)
  }

  return (
    <Container>
      <Title>Histórico de Cobros</Title>

      <Filters>
        <FormGroup>
          <Label>Mes</Label>
          <Input
            type="month"
            value={mes}
            onChange={(e) => setMes(e.target.value)}
          />
        </FormGroup>
        <FormGroup>
          <Label>Estado</Label>
          <Select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todos</option>
            <option value="PENDIENTE">Pendientes</option>
            <option value="PAGADO">Pagados</option>
          </Select>
        </FormGroup>
      </Filters>

      {loading && <EmptyMessage>Cargando...</EmptyMessage>}
      {error && <EmptyMessage>{error}</EmptyMessage>}

      {!loading && !error && history.length === 0 && (
        <EmptyMessage>No hay cobros en el histórico</EmptyMessage>
      )}

      {!loading && !error && history.map((item) => (
        <HistoryItem key={item.collection_id}>
          <HistoryHeader onClick={() => toggleExpand(item.collection_id)}>
            <HistoryInfo>
              <HistoryContract>Contrato: {item.contract_id}</HistoryContract>
              <HistoryDetail>
                {new Date(item.mes_cobro).toLocaleDateString("es-CL", { month: "long", year: "numeric" })} - ${Number(item.monto_cobro).toLocaleString("es-CL")} {item.moneda}
              </HistoryDetail>
              <HistoryDetail>
                Abonado: ${Number(item.total_abonado).toLocaleString("es-CL")} {item.moneda} | Pendiente: ${Number(item.saldo_pendiente).toLocaleString("es-CL")} {item.moneda}
              </HistoryDetail>
            </HistoryInfo>
            <StatusBadge $estado={item.estado}>{item.estado}</StatusBadge>
          </HistoryHeader>

          {expandedId === item.collection_id && item.conciliations.length > 0 && (
            <HistoryBody>
              <strong style={{ fontSize: "0.875rem" }}>Detalle de pagos:</strong>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "#6b7280", padding: "0.5rem 0", borderBottom: "1px solid #e5e7eb" }}>
                <span>Fecha</span>
                <span>Glosa</span>
                <span>Monto</span>
              </div>
              {item.conciliations.map((conciliation) => (
                <PaymentItem key={conciliation.id}>
                  <span>{conciliation.bank_movement.fecha.slice(0, 10)}</span>
                  <span>{conciliation.bank_movement.glosa}</span>
                  <span>{item.moneda} ${item.moneda === "UF"
                    ? (conciliation.monto_abonado / 40000).toFixed(2)
                    : Number(conciliation.monto_abonado).toLocaleString("es-CL")
                  }</span>
                </PaymentItem>
              ))}
            </HistoryBody>
          )}

          {expandedId === item.collection_id && item.conciliations.length === 0 && (
            <HistoryBody>
              <span style={{ fontSize: "0.875rem", color: "#6b7280" }}>No hay pagos registrados</span>
            </HistoryBody>
          )}
        </HistoryItem>
      ))}
    </Container>
  )
}
