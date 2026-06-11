"use client"

import { useState } from "react"
import styled from "styled-components"

import { BankMovement } from "@/lib/types"

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
`

const Title = styled.h3`
  margin: 0;
  font-size: 1.1rem;
`

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`

const Label = styled.label`
  font-weight: 600;
  font-size: 0.875rem;
  color: #374151;
`

const Input = styled.input`
  padding: 0.625rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.875rem;
  outline: none;

  &:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
  }
`

const Button = styled.button`
  padding: 0.625rem 1rem;
  background: #2563eb;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-weight: 600;
  font-size: 0.875rem;
  cursor: pointer;

  &:hover {
    background: #1d4ed8;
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

interface MovementFormProps {
  onSuccess: (movement: BankMovement) => void
}

export default function MovementForm({ onSuccess }: MovementFormProps): JSX.Element {
  const [fecha, setFecha] = useState("")
  const [glosa, setGlosa] = useState("")
  const [monto, setMonto] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL
      const response = await fetch(`${API_URL}/api/tasks/bank-movements/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fecha,
          glosa,
          monto: parseFloat(monto),
        }),
      })

      if (!response.ok) {
        const err = await response.json()
        const messages = Object.entries(err)
          .map(([field, msgs]) => `${field}: ${(msgs as string[]).join(", ")}`)
          .join("; ")
        throw new Error(messages || "Error al crear movimiento")
      }

      const data: BankMovement = await response.json()
      onSuccess(data)
      setFecha("")
      setGlosa("")
      setMonto("")
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Form onSubmit={handleSubmit}>
      <Title>Crear Transferencia</Title>

      <FormGroup>
        <Label>Fecha</Label>
        <Input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          required
        />
      </FormGroup>

      <FormGroup>
        <Label>Glosa</Label>
        <Input
          type="text"
          value={glosa}
          onChange={(e) => setGlosa(e.target.value)}
          placeholder="Descripción de la transferencia"
          required
        />
      </FormGroup>

      <FormGroup>
        <Label>Monto (CLP)</Label>
        <Input
          type="number"
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
          min="0.01"
          step="0.01"
          placeholder="0"
          required
        />
      </FormGroup>

      {error && <ErrorMessage>{error}</ErrorMessage>}
      {success && <SuccessMessage>Transferencia creada exitosamente</SuccessMessage>}

      <Button type="submit" disabled={loading}>
        {loading ? "Creando..." : "Crear Movimiento"}
      </Button>
    </Form>
  )
}
