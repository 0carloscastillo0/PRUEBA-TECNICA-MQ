"use client"

import styled from "styled-components"

import { Collection } from "@/lib/types"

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

const MonedaBadge = styled.span<{ $moneda: string }>`
  display: inline-block;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  background: ${(props) => (props.$moneda === "CLP" ? "#dbeafe" : "#fef3c7")};
  color: ${(props) => (props.$moneda === "CLP" ? "#1e40af" : "#92400e")};
`

const EmptyMessage = styled.p`
  color: #6b7280;
  text-align: center;
  padding: 2rem;
`

interface CollectionListProps {
  collections: Collection[]
  loading: boolean
}

export default function CollectionList({ collections, loading }: CollectionListProps): JSX.Element {
  if (loading) {
    return <Container><Title>Cobros</Title><EmptyMessage>Cargando...</EmptyMessage></Container>
  }

  return (
    <Container>
      <Title>Cobros registrados</Title>
      {collections.length === 0 ? (
        <EmptyMessage>No hay cobros registrados</EmptyMessage>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Contrato</Th>
              <Th>Mes</Th>
              <Th>Monto</Th>
              <Th>Moneda</Th>
            </tr>
          </thead>
          <tbody>
            {collections.map((collection) => (
              <tr key={collection.collection_id}>
                <Td>{collection.contract_id}</Td>
                <Td>{new Date(collection.mes_cobro).toLocaleDateString("es-CL", { month: "long", year: "numeric" })}</Td>
                <Td>${collection.monto_cobro.toLocaleString("es-CL")}</Td>
                <Td><MonedaBadge $moneda={collection.moneda}>{collection.moneda}</MonedaBadge></Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Container>
  )
}
