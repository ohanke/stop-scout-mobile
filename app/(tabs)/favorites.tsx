import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FavoritesCounter } from '../../components/FavoritesCounter';
import { container } from '../../src/di/container';
import { Stop } from '../../src/domain/entities/Stop';
import { useStore } from '../../src/store/useStore';

export default function FavoritesScreen() {
  const router = useRouter();
  const favoriteStops = useStore((state) => state.favoriteStops);
  const setSelectedStop = useStore((state) => state.setSelectedStop);
  const removeFavoriteOptimistic = useStore(
    (state) => state.removeFavoriteOptimistic
  );
  const updateFavoriteNoteOptimistic = useStore(
    (state) => state.updateFavoriteNoteOptimistic
  );

  const [editingStopId, setEditingStopId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const handleStartEditNote = (stop: Stop) => {
    setEditingStopId(stop.stopId);
    setNoteDraft(stop.notes ?? '');
  };

  const handleSaveNote = async (stopId: number) => {
    await updateFavoriteNoteOptimistic(
      stopId,
      noteDraft.trim(),
      container.stopRepository
    );
    setEditingStopId(null);
    setNoteDraft('');
  };

  const handleOpenDepartures = (stop: Stop) => {
    setSelectedStop(stop);
    router.navigate('/');
  };

  return (
    <View style={styles.container}>
      <FavoritesCounter />

      <FlatList
        data={favoriteStops}
        keyExtractor={(item) => String(item.stopId)}
        renderItem={({ item }) => {
          const isEditing = editingStopId === item.stopId;

          return (
            <View style={styles.favoriteCard}>
              <View style={styles.cardHeader}>
                <View style={styles.titleBlock}>
                  <Text style={styles.stopName}>{item.stopName}</Text>
                  <Text style={styles.stopMeta}>
                    Słupek #{item.stopId} • {item.coordinates.latitude.toFixed(4)},{' '}
                    {item.coordinates.longitude.toFixed(4)}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() =>
                    removeFavoriteOptimistic(item.stopId, container.stopRepository)
                  }
                >
                  <Text style={styles.removeButtonText}>Usuń</Text>
                </TouchableOpacity>
              </View>

              {Boolean(item.notes) && !isEditing ? (
                <Text style={styles.noteText}>Notatka: {item.notes}</Text>
              ) : null}

              {isEditing ? (
                <View style={styles.noteEditorContainer}>
                  <TextInput
                    style={styles.noteInput}
                    value={noteDraft}
                    onChangeText={setNoteDraft}
                    placeholder="Np. Peron 2 w stronę Wrzeszcza..."
                    placeholderTextColor="#9CA3AF"
                  />
                  <View style={styles.editorActionsRow}>
                    <TouchableOpacity
                      style={styles.saveNoteButton}
                      onPress={() => handleSaveNote(item.stopId)}
                    >
                      <Text style={styles.saveNoteText}>Zapisz</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.cancelNoteButton}
                      onPress={() => setEditingStopId(null)}
                    >
                      <Text style={styles.cancelNoteText}>Anuluj</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.departuresButton}
                    onPress={() => handleOpenDepartures(item)}
                  >
                    <Text style={styles.departuresButtonText}>Pokaż odjazdy</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.editNoteButton}
                    onPress={() => handleStartEditNote(item)}
                  >
                    <Text style={styles.editNoteButtonText}>
                      {Boolean(item.notes) ? 'Edytuj notatkę' : '+ Dodaj notatkę'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>Brak ulubionych przystanków</Text>
            <Text style={styles.emptySubtitle}>
              Dodaj przystanek z ekranu Odjazdów lub kliknij pinezkę na Mapie.
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#F3F4F6',
  },
  favoriteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleBlock: {
    flex: 1,
    marginRight: 10,
  },
  stopName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  stopMeta: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  removeButton: {
    backgroundColor: '#FEE2E2',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  removeButtonText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '700',
  },
  noteText: {
    marginTop: 8,
    fontSize: 13,
    color: '#374151',
    backgroundColor: '#F9FAFB',
    padding: 8,
    borderRadius: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 10,
  },
  departuresButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  departuresButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  editNoteButton: {
    backgroundColor: '#E5E7EB',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  editNoteButtonText: {
    color: '#374151',
    fontSize: 13,
    fontWeight: '600',
  },
  noteEditorContainer: {
    marginTop: 10,
  },
  noteInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#F9FAFB',
    marginBottom: 8,
  },
  editorActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  saveNoteButton: {
    backgroundColor: '#059669',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  saveNoteText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  cancelNoteButton: {
    backgroundColor: '#E5E7EB',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  cancelNoteText: {
    color: '#374151',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 48,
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
  listContent: {
    paddingBottom: 24,
  },
});
