import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
} from 'react-native';

interface Announcement {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
}

const mockAnnouncements: Announcement[] = [
  { id: '1', title: 'Water Supply Maintenance', content: 'Water supply will be cut tomorrow from 10 AM to 2 PM for maintenance', isPinned: true, createdAt: '2024-12-14' },
  { id: '2', title: 'Annual General Meeting', content: 'AGM scheduled for next month. Please confirm your attendance.', isPinned: false, createdAt: '2024-12-10' },
];

export default function AnnouncementsScreen() {
  const [announcements] = useState<Announcement[]>(mockAnnouncements);

  const renderAnnouncement = ({ item }: { item: Announcement }) => (
    <View style={styles.announcementCard}>
      <View style={styles.announcementHeader}>
        <Text style={styles.announcementTitle}>{item.title}</Text>
        {item.isPinned && (
          <Text style={styles.pinnedBadge}>📌 Pinned</Text>
        )}
      </View>
      <Text style={styles.announcementContent}>{item.content}</Text>
      <Text style={styles.announcementDate}>Posted: {item.createdAt}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Announcements</Text>
      <FlatList
        data={announcements}
        keyExtractor={(item) => item.id}
        renderItem={renderAnnouncement}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No announcements yet</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
  announcementCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  announcementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  announcementTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  pinnedBadge: {
    fontSize: 12,
    color: '#f59e0b',
  },
  announcementContent: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 10,
  },
  announcementDate: {
    fontSize: 12,
    color: '#6b7280',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6b7280',
    padding: 40,
  },
});
