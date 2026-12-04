import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { DepartureCard } from '../../components/DepartureCard';
import { container } from '../../src/di/container';
import { Departure } from '../../src/domain/entities/Departure';
import { Stop } from '../../src/domain/entities/Stop';
import { Coordinates } from '../../src/domain/value-objects/Coordinates';
import { useStore } from '../../src/store/useStore';

const DEFAULT_HUB_STOP = new Stop(
  2072,
  'Dworzec Główny',
  new Coordinates(54.352, 18.646)
);

export default function DeparturesScreen() {
  const selectedStop = useStore((state) => state.selectedStop);
  const setSelectedStop = useStore((state) => state.setSelectedStop);
  const favoriteStops = useStore((state) => state.favoriteStops);
  const addFavoriteOptimistic = useStore((state) => state.addFavoriteOptimistic);
  const removeFavoriteOptimistic = useStore(
    (state) => state.removeFavoriteOptimistic
  );

  const activeStop = selectedStop ?? DEFAULT_HUB_STOP;

  const [departures, setDepartures] = useState<Departure[]>([]);
  const [loadedStopId, setLoadedStopId] = useState<number | null>(null);
  const [cachedStops, setCachedStops] = useState<Stop[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isStopsSynced, setIsStopsSynced] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isLoadingDepartures = loadedStopId !== activeStop.stopId && !errorMessage;

  const isFavoriteStop = useMemo(
    () => favoriteStops.some((stop) => stop.stopId === activeStop.stopId),
    [favoriteStops, activeStop.stopId]
  );

  const matchingStops = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) {
      return [];
    }

    return cachedStops
      .filter(
        (stop) =>
          stop.stopName.toLowerCase().includes(normalizedQuery) ||
          String(stop.stopId).includes(normalizedQuery)
      )
      .slice(0, 6);
  }, [cachedStops, searchQuery]);

  const handleRefreshDepartures = useCallback(async (stopId: number) => {
    try {
      setErrorMessage(null);
      setIsRefreshing(true);
      const liveDepartures = await container.liveDeparturesUseCase.execute(stopId);
      setDepartures(liveDepartures);
      setLoadedStopId(stopId);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Nie udało się pobrać odjazdów na żywo z ZTM Gdańsk.';
      setErrorMessage(message);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    container.syncStopsUseCase
      .execute(false)
      .then((stops) => {
        if (!isCancelled) {
          setCachedStops(stops);
          setIsStopsSynced(true);
        }
      })
      .catch((error) => {
        console.warn('Nie udało się zsynchronizować listy przystanków:', error);
        if (!isCancelled) {
          setIsStopsSynced(true);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    let isCancelled = false;
    const targetStopId = activeStop.stopId;

    container.liveDeparturesUseCase
      .execute(targetStopId)
      .then((liveDepartures) => {
        if (!isCancelled) {
          setErrorMessage(null);
          setDepartures(liveDepartures);
          setLoadedStopId(targetStopId);
        }
      })
      .catch((error) => {
        if (!isCancelled) {
          const message =
            error instanceof Error
              ? error.message
              : 'Nie udało się pobrać odjazdów na żywo z ZTM Gdańsk.';
          setErrorMessage(message);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [activeStop.stopId]);

  const handleToggleFavorite = async () => {
    if (isFavoriteStop) {
      await removeFavoriteOptimistic(activeStop.stopId, container.stopRepository);
    } else {
      await addFavoriteOptimistic(activeStop, container.stopRepository);
    }
  };

  const handleSelectSearchStop = (stop: Stop) => {
    setSelectedStop(stop);
    setSearchQuery('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.stopHeaderCard}>
        <View style={styles.stopHeaderTopRow}>
          <View style={styles.stopTitleContainer}>
            <Text style={styles.stopTitle}>{activeStop.stopName}</Text>
            <Text style={styles.stopSubtitle}>
              Słupek #{activeStop.stopId} • ZTM Gdańsk Live
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.favoriteButton,
              isFavoriteStop ? styles.favoriteButtonActive : null,
            ]}
            onPress={handleToggleFavorite}
          >
            <Text
              style={[
                styles.favoriteButtonText,
                isFavoriteStop ? styles.favoriteButtonTextActive : null,
              ]}
            >
              {isFavoriteStop ? '★ Ulubiony' : '☆ Zapisz'}
            </Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={
            !isStopsSynced
              ? 'Synchronizacja przystanków ZTM...'
              : `Szukaj przystanku (${cachedStops.length} w bazie SQLite)...`
          }
          placeholderTextColor="#9CA3AF"
        />

        {matchingStops.length > 0 ? (
          <View style={styles.searchResultsContainer}>
            {matchingStops.map((stop) => (
              <TouchableOpacity
                key={stop.stopId}
                style={styles.searchResultRow}
                onPress={() => handleSelectSearchStop(stop)}
              >
                <Text style={styles.searchResultName}>{stop.stopName}</Text>
                <Text style={styles.searchResultId}>#{stop.stopId}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </View>

      {Boolean(errorMessage) ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => handleRefreshDepartures(activeStop.stopId)}
          >
            <Text style={styles.retryButtonText}>Ponów</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {isLoadingDepartures ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>Pobieranie odjazdów ZTM...</Text>
        </View>
      ) : (
        <FlatList
          data={departures}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <DepartureCard
              routeId={item.routeNumber.value}
              headsign={item.headsign}
              theoreticalTime={item.theoreticalTime}
              estimatedTime={item.estimatedTime}
              delayInSeconds={item.delay.seconds}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => handleRefreshDepartures(activeStop.stopId)}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>Brak nadchodzących odjazdów</Text>
              <Text style={styles.emptySubtitle}>
                Pociągnij w dół, aby odświeżyć rozkład dla słupka #{activeStop.stopId}.
              </Text>
            </View>
          }
          contentContainerStyle={styles.listContentContainer}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
    backgroundColor: '#F3F4F6',
  },
  stopHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  stopHeaderTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  stopTitleContainer: {
    flex: 1,
    marginRight: 10,
  },
  stopTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#111827',
  },
  stopSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  favoriteButton: {
    backgroundColor: '#EFF6FF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  favoriteButtonActive: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
  },
  favoriteButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  favoriteButtonTextActive: {
    color: '#B45309',
  },
  searchInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
  },
  searchResultsContainer: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  searchResultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  searchResultName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  searchResultId: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 8,
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    marginRight: 10,
  },
  retryButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#4B5563',
    fontSize: 14,
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 6,
    textAlign: 'center',
  },
  listContentContainer: {
    paddingBottom: 24,
  },
});
