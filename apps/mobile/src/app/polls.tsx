import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';

interface Poll {
  id: string;
  title: string;
  description?: string;
  isActive: boolean;
  options: Array<{ id: string; text: string; order: number; votes: number }>;
  userVote?: string | null;
}

interface ApiPoll {
  id: string;
  title: string;
  description?: string | null;
  isActive: boolean;
  userVote?: string | null;
  options: Array<{
    id: string;
    text: string;
    order: number;
    _count: { votes: number };
  }>;
}

export default function PollsScreen() {
  const { user, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [options, setOptions] = useState(['', '']);

  const { data: polls = [], isLoading, isError } = useQuery({
    queryKey: ['polls', user?.id],
    enabled: !authLoading && Boolean(user),
    queryFn: async () => {
      const res = await api.get('/polls');
      const apiPolls = res.data.data as ApiPoll[];
      return apiPolls.map((poll): Poll => ({
        id: poll.id,
        title: poll.title,
        description: poll.description ?? undefined,
        isActive: poll.isActive,
        userVote: poll.userVote,
        options: poll.options
          .map((option) => ({
            id: option.id,
            text: option.text,
            order: option.order,
            votes: option._count.votes,
          }))
          .sort((a, b) => a.order - b.order),
      }));
    },
  });

  const voteMutation = useMutation({
    mutationFn: async ({ pollId, optionId }: { pollId: string; optionId: string }) => {
      await api.post(`/polls/${pollId}/vote`, { optionId });
      return { pollId, optionId };
    },
    onSuccess: ({ pollId, optionId }) => {
      const previousVote = polls.find((poll) => poll.id === pollId)?.userVote;
      queryClient.invalidateQueries({ queryKey: ['polls', user?.id] });
      Alert.alert(
        'Success',
        previousVote && previousVote !== optionId
          ? 'Your vote has been changed'
          : 'Your vote has been recorded'
      );
    },
    onError: (error: any) => {
      Alert.alert('Error', error.response?.data?.message || 'Failed to record vote');
    },
  });

  const createPollMutation = useMutation({
    mutationFn: async (poll: { title: string; options: string[] }) => {
      const res = await api.post('/polls', poll);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['polls', user?.id] });
      Alert.alert('Success', 'Poll created successfully');
      setModalVisible(false);
      setTitle('');
      setOptions(['', '']);
    },
    onError: (error: any) => {
      Alert.alert('Error', error.response?.data?.message || 'Failed to create poll');
    },
  });

  const handleVote = (pollId: string, optionId: string) => {
    voteMutation.mutate({ pollId, optionId });
  };

  const handleCreatePoll = () => {
    const trimmedTitle = title.trim();
    const trimmedOptions = options.map((option) => option.trim());
    if (!trimmedTitle || trimmedOptions.some((option) => !option)) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    createPollMutation.mutate({ title: trimmedTitle, options: trimmedOptions });
  };

  const renderPoll = ({ item }: { item: Poll }) => (
    <View style={styles.pollCard}>
      <View style={styles.pollHeader}>
        <Text style={styles.pollTitle}>{item.title}</Text>
        <View style={[styles.statusBadge, item.isActive ? styles.activeBadge : styles.closedBadge]}>
          <Text style={styles.statusText}>{item.isActive ? 'Active' : 'Closed'}</Text>
        </View>
      </View>
      {item.description && (
        <Text style={styles.pollDescription}>{item.description}</Text>
      )}
      <View style={styles.optionsContainer}>
        {item.options.map((opt) => (
          <TouchableOpacity
            key={opt.id}
            style={[
              styles.optionButton,
              item.userVote === opt.id && styles.selectedOptionButton,
            ]}
            onPress={() => item.isActive && handleVote(item.id, opt.id)}
            disabled={!item.isActive || voteMutation.isPending}
          >
            <View style={styles.optionContent}>
              <Text style={styles.optionText}>{opt.text}</Text>
              <Text style={styles.voteCount}>{opt.votes} votes</Text>
            </View>
            {item.userVote === opt.id && (
              <View style={styles.userVoteBadge}>
                <Text style={styles.userVoteText}>
                  {item.isActive ? 'Change Vote' : 'Your Vote'}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  if (authLoading || isLoading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (isError || !user) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.errorText}>Failed to load polls.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Polls & Voting</Text>

      <FlatList
        data={polls}
        keyExtractor={(item) => item.id}
        renderItem={renderPoll}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No polls available.</Text>
        }
      />

      {['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role) && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create New Poll</Text>

            <TextInput
              style={styles.input}
              placeholder="Poll Title"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Options (at least 2)</Text>
            {options.map((opt, idx) => (
              <TextInput
                key={idx}
                style={styles.input}
                placeholder={`Option ${idx + 1}`}
                value={opt}
                onChangeText={(text) => {
                  const newOptions = [...options];
                  newOptions[idx] = text;
                  setOptions(newOptions);
                }}
              />
            ))}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.button,
                  styles.submitButton,
                  createPollMutation.isPending && styles.disabledButton,
                ]}
                onPress={handleCreatePoll}
                disabled={createPollMutation.isPending}
              >
                <Text style={styles.submitButtonText}>
                  {createPollMutation.isPending ? 'Creating...' : 'Create'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 16,
  },
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  list: {
    padding: 15,
  },
  pollCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  pollHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  pollTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  pollDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadge: {
    backgroundColor: '#d1fae5',
  },
  closedBadge: {
    backgroundColor: '#e5e7eb',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  optionsContainer: {
    gap: 8,
  },
  optionButton: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
  },
  selectedOptionButton: {
    backgroundColor: '#f0fdf4',
    borderColor: '#4F46E5',
  },
  optionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionText: {
    fontSize: 14,
    color: '#1f2937',
  },
  voteCount: {
    fontSize: 12,
    color: '#6b7280',
  },
  userVoteBadge: {
    alignSelf: 'flex-end',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  userVoteText: {
    fontSize: 10,
    color: '#fff',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6b7280',
    marginTop: 50,
    fontSize: 16,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    backgroundColor: '#4F46E5',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  fabText: {
    fontSize: 28,
    color: '#fff',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 15,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    color: '#374151',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
  },
  cancelButtonText: {
    color: '#4b5563',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#4F46E5',
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
});