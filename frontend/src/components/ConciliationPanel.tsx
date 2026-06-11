"use client"

import { useEffect, useState } from "react"
import styled from "styled-components"

import { BankMovement, Collection } from "@/lib/types"

// ============================================================
// FLUJO 3: Panel de Conciliación
// ============================================================
// Componente que permite al usuario:
// 1. Seleccionar una transferencia bancaria (solo con monto_disponible > 0)
// 2. Seleccionar uno o más cobros a conciliar
// 3. Ingresar montos (en la moneda del cobro: CLP o UF)
// 4. Enviar conciliación al backend
//
// Lógica clave:
// - Para cobros UF: convierte monto UF → CLP antes de enviar
//   UF_TO_CLP = 40000 (constante fija)
// - Muestra resumen: monto_disponible vs totalSeleccionado
// - Valida que todos los montos seleccionados sean > 0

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

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
`

const Label = styled.label`
  font-weight: 600;
  font-size: 0.875rem;
  color: #374151;
`

const Select = styled.select`
  padding: 0.625rem 0.75rem;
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

const CollectionItem = styled.div<{ $selected: boolean }>`
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem;
  border: 1px solid ${(props) => (props.$selected ? "#2563eb" : "#e5e7eb")};
  border-radius: 6px;
  margin-bottom: 0.5rem;
  background: ${(props) => (props.$selected ? "#eff6ff" : "#ffffff")};

  &:hover {
    background: ${(props) => (props.$selected ? "#dbeafe" : "#f9fafb")};
  }
`

const Checkbox = styled.input`
  width: 18px;
  height: 18px;
  cursor: pointer;
`

const CollectionInfo = styled.div`
  flex: 1;
`

const CollectionName = styled.span`
  font-weight: 600;
  font-size: 0.875rem;
`

const CollectionDetail = styled.span`
  display: block;
  font-size: 0.75rem;
  color: #6b7280;
`

const AmountInput = styled.input`
  width: 120px;
  padding: 0.5rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 0.875rem;
  text-align: right;

  &:focus {
    border-color: #2563eb;
    outline: none;
  }
`

const Button = styled.button`
  padding: 0.625rem 1rem;
  background: #16a34a;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-weight: 600;
  font-size: 0.875rem;
  cursor: pointer;
  margin-top: 1rem;

  &:hover {
    background: #15803d;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`

const ErrorMessage = styled.p`
  margin: 0;
  color: #dc2626;
  font-size: 0.875rem;
`

const SuccessMessage = styled.p`
  margin: 0;
  color: #16a34a;
  font-size: 0.875rem;
`

interface ConciliationPanelProps {
  movements: BankMovement[]
  onSuccess: () => void
}

export default function ConciliationPanel({ movements, onSuccess }: ConciliationPanelProps): JSX.Element {
  const [selectedMovement, setSelectedMovement] = useState<string>("")
  const [collections, setCollections] = useState<Collection[]>([])
  const [selectedCollections, setSelectedCollections] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(false)
  const [loadingCollections, setLoadingCollections] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (selectedMovement) {
      setLoadingCollections(true)
      const API_URL = process.env.NEXT_PUBLIC_API_URL
      fetch(`${API_URL}/api/tasks/collections/`)
        .then((res) => res.json())
        .then((data) => setCollections(data))
        .catch(() => setError("Error al cargar cobros"))
        .finally(() => setLoadingCollections(false))
    }
  }, [selectedMovement])

  const handleToggleCollection = (collectionId: string): void => {
    setSelectedCollections((prev) => {
      const next = { ...prev }
      if (next[collectionId]) {
        delete next[collectionId]
      } else {
        next[collectionId] = 0
      }
      return next
    })
  }

  const handleAmountChange = (collectionId: string, amount: string): void => {
    setSelectedCollections((prev) => ({
      ...prev,
      [collectionId]: parseFloat(amount) || 0,
    }))
  }

  const handleSubmit = async (): Promise<void> => {
    if (!selectedMovement) {
      setError("Seleccione un movimiento bancario")
      return
    }

    const hasEmptyAmount = Object.entries(selectedCollections).some(([_, amount]) => amount <= 0)
    if (hasEmptyAmount) {
      setError("Ingrese un monto para todos los cobros seleccionados")
      return
    }

    const conciliations = Object.entries(selectedCollections)
      .map(([collectionId, amount]) => {
        const collection = collections.find((c) => c.collection_id === collectionId)
        const montoAbonado = collection?.moneda === "UF" ? amount * UF_TO_CLP : amount
        return {
          collection_id: collectionId,
          monto_abonado: montoAbonado,
        }
      })

    if (conciliations.length === 0) {
      setError("Seleccione al menos un cobro con monto")
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL
      const response = await fetch(`${API_URL}/api/tasks/conciliate/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bank_movement_id: selectedMovement,
          conciliations,
        }),
      })

      if (!response.ok) {
        const err = await response.json()
        const messages = err.error
          ? err.error
          : Object.entries(err)
              .map(([field, msgs]) => `${field}: ${(msgs as string[]).join(", ")}`)
              .join("; ")
        throw new Error(messages || "Error al conciliar")
      }

      setSuccess(true)
      setSelectedMovement("")
      setSelectedCollections({})
      onSuccess()
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setLoading(false)
    }
  }

  const selectedMovementData = movements.find((m) => m.bank_movement_id === selectedMovement)
  const UF_TO_CLP = 40000
  const totalSelected = Object.entries(selectedCollections).reduce((sum, [id, amount]) => {
    const collection = collections.find((c) => c.collection_id === id)
    if (collection?.moneda === "UF") return sum + (amount * UF_TO_CLP)
    return sum + amount
  }, 0)

  return (
    <Container>
      <Title>Conciliación</Title>

      <FormGroup>
        <Label>Seleccionar Transferencia</Label>
        <Select value={selectedMovement} onChange={(e) => setSelectedMovement(e.target.value)}>
          <option value="">-- Seleccionar --</option>
          {movements.filter((m) => m.monto_disponible > 0).map((movement) => (
            <option key={movement.bank_movement_id} value={movement.bank_movement_id}>
              {movement.fecha} - ${movement.monto_disponible.toLocaleString("es-CL")} - {movement.glosa}
            </option>
          ))}
        </Select>
      </FormGroup>

      {selectedMovementData && (
        <p style={{ fontSize: "0.875rem", color: "#374151", marginBottom: "1rem" }}>
          Monto disponible: <strong>${selectedMovementData.monto_disponible.toLocaleString("es-CL")}</strong>
          {" | "}Seleccionado: <strong>${totalSelected.toLocaleString("es-CL")}</strong>
        </p>
      )}

      {loadingCollections && <p>Cargando cobros...</p>}

      {collections.length > 0 && (
        <>
          <Label>Seleccionar Cobros</Label>
          {collections.map((collection) => (
            <CollectionItem key={collection.collection_id} $selected={!!selectedCollections[collection.collection_id]}>
              <Checkbox
                type="checkbox"
                checked={!!selectedCollections[collection.collection_id]}
                onChange={() => handleToggleCollection(collection.collection_id)}
              />
              <CollectionInfo>
                <CollectionName>{collection.contract_id}</CollectionName>
                <CollectionDetail>
                  {new Date(collection.mes_cobro).toLocaleDateString("es-CL", { month: "long", year: "numeric" })} - ${collection.monto_cobro.toLocaleString("es-CL")} {collection.moneda}
                </CollectionDetail>
              </CollectionInfo>
              {selectedCollections[collection.collection_id] !== undefined && (
                <AmountInput
                  type="number"
                  value={selectedCollections[collection.collection_id] || ""}
                  onChange={(e) => handleAmountChange(collection.collection_id, e.target.value)}
                  min="0.01"
                  step="0.01"
                  placeholder={`Monto en ${collection.moneda}`}
                />
              )}
            </CollectionItem>
          ))}
        </>
      )}

      {error && <ErrorMessage>{error}</ErrorMessage>}
      {success && <SuccessMessage>Conciliación realizada exitosamente</SuccessMessage>}

      <Button onClick={handleSubmit} disabled={loading || !selectedMovement}>
        {loading ? "Conciliando..." : "Conciliar"}
      </Button>
    </Container>
  )
}
