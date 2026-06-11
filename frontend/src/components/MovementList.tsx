"use client"

import styled from "styled-components"

import { BankMovement } from "@/lib/types"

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

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
`

const Th = styled.th`
  text-align: left;
  padding: 0.75rem;
  border-bottom: 2px solid #e5e7eb;
  color: #6b7280;
  font-weight: 600;
`

const Td = styled.td`
  padding: 0.75rem;
  border-bottom: 1px solid #f3f4f6;
`

const EmptyMessage = styled.p`
  color: #6b7280;
  text-align: center;
  padding: 2rem;
`

interface MovementListProps {
  movements: BankMovement[]
  loading: boolean
}

export default function MovementList({ movements, loading }: MovementListProps): JSX.Element {
  if (loading) {
    return <Container><Title>Transferencias</Title><EmptyMessage>Cargando...</EmptyMessage></Container>
  }

  return (
    <Container>
      <Title>Transferencias registradas</Title>
      {movements.length === 0 ? (
        <EmptyMessage>No hay transferencias registradas</EmptyMessage>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Fecha</Th>
              <Th>Glosa</Th>
              <Th>Monto</Th>
              <Th>Monto Disponible</Th>
            </tr>
          </thead>
          <tbody>
            {movements.map((movement) => (
              <tr key={movement.bank_movement_id}>
                <Td>{new Date(movement.fecha).toLocaleDateString("es-CL")}</Td>
                <Td>{movement.glosa}</Td>
                <Td>${movement.monto.toLocaleString("es-CL")}</Td>
                <Td>${movement.monto_disponible.toLocaleString("es-CL")}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Container>
  )
}
