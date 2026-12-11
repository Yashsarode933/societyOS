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
import api from '../lib/api';

interface ForumPost {
  id: string;
  title: string;
  content: string;
  author: string;
  createdAt: string;
  replies: Array<{
    id: string;
    content: string;
    author: string;
  }>;
}

interface ApiForumPost {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  user: { firstName: string | null; lastName: string | null };
  replies: Array<{
    id: string;
    content: string;
    user: { firstName: string | null; lastName: string | null };
  }>;
}

export default function ForumScreen() {
  const queryClient = useQueryClient();
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const { data: posts = [], isLoading, isError } = useQuery({
    queryKey: ['forum-posts'],
    queryFn: async () => {
      const res = await api.get('/forum');
      const apiPosts = res.data.data as ApiForumPost[];
      return apiPosts.map((post): ForumPost => ({
        id: post.id,
        title: post.title,
        content: post.content,
        author: [post.user.firstName, post.user.lastName].filter(Boolean).join(' ') || 'Resident',
        createdAt: new Date(post.createdAt).toLocaleDateString(),
        replies: post.replies.map((reply) => ({
          id: reply.id,
          content: reply.content,
          author: [reply.user.firstName, reply.user.lastName].filter(Boolean).join(' ') || 'Resident',
        })),
      }));
    },
  });

  const createPostMutation = useMutation({
    mutationFn: async (post: { title: string; content: string }) => {
      const res = await api.post('/forum', post);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forum-posts'] });
      Alert.alert('Success', 'Post created successfully');
      setModalVisible(false);
      setTitle('');
      setContent('');
    },
    onError: (error: any) => {
      Alert.alert('Error', error.response?.data?.message || 'Failed to create post');
    },
  });

  const createReplyMutation = useMutation({
    mutationFn: async ({ postId, replyContent }: { postId: string; replyContent: string }) => {
      await api.post(`/forum/${postId}/replies`, { content: replyContent });
      return postId;
    },
    onSuccess: (postId) => {
      queryClient.invalidateQueries({ queryKey: ['forum-posts'] });
      setReplyDrafts((currentDrafts) => ({ ...currentDrafts, [postId]: '' }));
    },
    onError: (error: any) => {
      Alert.alert('Error', error.response?.data?.message || 'Failed to post reply');
    },
  });

  const handleSubmitReply = (postId: string) => {
    const replyContent = replyDrafts[postId]?.trim();
    if (!replyContent) {
      return;
    }

    createReplyMutation.mutate({ postId, replyContent });
  };

  const handleCreatePost = () => {
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedContent) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    createPostMutation.mutate({ title: trimmedTitle, content: trimmedContent });
  };

  const renderPost = ({ item }: { item: ForumPost }) => (
    <View style={styles.postCard}>
      <Text style={styles.postTitle}>{item.title}</Text>
      <Text style={styles.postMeta}>
        {item.author} • {item.createdAt}
      </Text>
      <Text style={styles.postContent}>{item.content}</Text>

      {item.replies.length > 0 && (
        <View style={styles.repliesContainer}>
          <Text style={styles.repliesHeader}>Replies ({item.replies.length})</Text>
          {item.replies.map((reply) => (
            <View key={reply.id} style={styles.replyItem}>
              <Text style={styles.replyContent}>{reply.content}</Text>
              <Text style={styles.replyAuthor}>- {reply.author}</Text>
            </View>
          ))}
        </View>
      )}

      <TextInput
        style={styles.replyInput}
        placeholder="Write a reply..."
        value={replyDrafts[item.id] ?? ''}
        onChangeText={(reply) =>
          setReplyDrafts((currentDrafts) => ({
            ...currentDrafts,
            [item.id]: reply,
          }))
        }
        multiline
      />
      <TouchableOpacity
        style={styles.replySubmitButton}
        onPress={() => handleSubmitReply(item.id)}
        disabled={createReplyMutation.isPending}
      >
        <Text style={styles.replySubmitButtonText}>
          {createReplyMutation.isPending ? 'Sending...' : 'Reply'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.errorText}>Failed to load forum posts.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Community Forum</Text>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={renderPost}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No posts available.</Text>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create New Post</Text>

            <TextInput
              style={styles.input}
              placeholder="Post Title"
              value={title}
              onChangeText={setTitle}
            />

            <TextInput
              style={[styles.input, styles.contentInput]}
              placeholder="Content"
              value={content}
              onChangeText={setContent}
              multiline
              numberOfLines={4}
            />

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
                  createPostMutation.isPending && styles.disabledButton,
                ]}
                onPress={handleCreatePost}
                disabled={createPostMutation.isPending}
              >
                <Text style={styles.submitButtonText}>
                  {createPostMutation.isPending ? 'Posting...' : 'Post'}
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
  postCard: {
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
  postTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  postMeta: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 8,
  },
  postContent: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 12,
  },
  repliesContainer: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 10,
    marginTop: 5,
  },
  repliesHeader: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4b5563',
    marginBottom: 8,
  },
  replyItem: {
    backgroundColor: '#f9fafb',
    padding: 10,
    borderRadius: 6,
    marginBottom: 6,
  },
  replyContent: {
    fontSize: 13,
    color: '#374151',
  },
  replyAuthor: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 4,
  },
  replyInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 10,
    marginTop: 10,
    fontSize: 14,
  },
  replySubmitButton: {
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  replySubmitButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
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
  contentInput: {
    height: 100,
    textAlignVertical: 'top',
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
});