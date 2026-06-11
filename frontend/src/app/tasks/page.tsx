"use client"

import { useCallback, useEffect, useState } from "react"
import styled from "styled-components"

import CollectionForm from "@/components/CollectionForm"
import CollectionList from "@/components/CollectionList"
import ConciliationPanel from "@/components/ConciliationPanel"
import HistoryView from "@/components/HistoryView"
import MovementForm from "@/components/MovementForm"
import MovementList from "@/components/MovementList"
import { BankMovement, Collection } from "@/lib/types"

const Wrapper = styled.main`
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1rem;
`

const Title = styled.h1`
  margin: 0 0 2rem;
  font-size: 1.75rem;
  color: #111827;
`

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
  margin-bottom: 2rem;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`

const Section = styled.section`
  margin-bottom: 2rem;
`

const SectionTitle = styled.h2`
  margin: 0 0 1rem;
  font-size: 1.25rem;
  color: #374151;
  padding-bottom: 0.5rem;
  border-bottom: 2px solid #e5e7eb;
`

const TabContainer = styled.div`
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
`

const Tab = styled.button<{ $active: boolean }>`
  padding: 0.625rem 1rem;
  background: ${(props) => (props.$active ? "#2563eb" : "#f3f4f6")};
  color: ${(props) => (props.$active ? "#ffffff" : "#374151")};
  border: none;
  border-radius: 6px;
  font-weight: 600;
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: ${(props) => (props.$active ? "#1d4ed8" : "#e5e7eb")};
  }
`

const ErrorBanner = styled.div`
  padding: 1rem;
  background: #fee2e2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  color: #991b1b;
  margin-bottom: 1.5rem;
`

export default function TasksPage(): JSX.Element {
  const [movements, setMovements] = useState<BankMovement[]>([])
  const [collections, setCollections] = useState<Collection[]>([])
  const [loadingMovements, setLoadingMovements] = useState(true)
  const [loadingCollections, setLoadingCollections] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<"movements" | "collections" | "conciliation" | "history">("movements")

  const loadMovements = useCallback(async () => {
    setLoadingMovements(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL
      const response = await fetch(`${API_URL}/api/tasks/bank-movements/`)
      if (!response.ok) throw new Error("Error al cargar movimientos")
      const data = await response.json()
      setMovements(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setLoadingMovements(false)
    }
  }, [])

  const loadCollections = useCallback(async () => {
    setLoadingCollections(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL
      const response = await fetch(`${API_URL}/api/tasks/collections/`)
      if (!response.ok) throw new Error("Error al cargar cobros")
      const data = await response.json()
      setCollections(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setLoadingCollections(false)
    }
  }, [])

  useEffect(() => {
    loadMovements()
    loadCollections()
  }, [loadMovements, loadCollections])

  const handleMovementCreated = (movement: BankMovement): void => {
    setMovements((prev) => [movement, ...prev])
  }

  const handleCollectionCreated = (collection: Collection): void => {
    setCollections((prev) => [collection, ...prev])
  }

  const handleConciliationSuccess = (): void => {
    loadMovements()
    loadCollections()
  }

  return (
    <Wrapper>
      <Title>Conciliación de Pagos</Title>

      {error && <ErrorBanner>{error}</ErrorBanner>}

      <TabContainer>
        <Tab $active={activeTab === "movements"} onClick={() => setActiveTab("movements")}>
          Transferencias
        </Tab>
        <Tab $active={activeTab === "collections"} onClick={() => setActiveTab("collections")}>
          Cobros
        </Tab>
        <Tab $active={activeTab === "conciliation"} onClick={() => setActiveTab("conciliation")}>
          Conciliación
        </Tab>
        <Tab $active={activeTab === "history"} onClick={() => setActiveTab("history")}>
          Histórico
        </Tab>
      </TabContainer>

      {activeTab === "movements" && (
        <Section>
          <SectionTitle>Gestión de Transferencias</SectionTitle>
          <Grid>
            <MovementForm onSuccess={handleMovementCreated} />
            <MovementList movements={movements} loading={loadingMovements} />
          </Grid>
        </Section>
      )}

      {activeTab === "collections" && (
        <Section>
          <SectionTitle>Gestión de Cobros</SectionTitle>
          <Grid>
            <CollectionForm onSuccess={handleCollectionCreated} />
            <CollectionList collections={collections} loading={loadingCollections} />
          </Grid>
        </Section>
      )}

      {activeTab === "conciliation" && (
        <Section>
          <SectionTitle>Conciliación de Pagos</SectionTitle>
          <ConciliationPanel movements={movements} onSuccess={handleConciliationSuccess} />
        </Section>
      )}

      {activeTab === "history" && (
        <Section>
          <SectionTitle>Histórico de Cobros</SectionTitle>
          <HistoryView />
        </Section>
      )}
    </Wrapper>
  )
}
