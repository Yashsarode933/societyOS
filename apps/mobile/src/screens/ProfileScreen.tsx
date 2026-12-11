import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';

interface UserProfile {
  firstName: string | null;
  lastName: string | null;
  email: string;
  phone: string | null;
  flatNumber: string | null;
  block: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelation: string | null;
  vehicleMake: string | null;
  vehicleModel: string | null;
  vehicleNumber: string | null;
}

export const ProfileScreen = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState<UserProfile>({
    firstName: '',
    lastName: '',
    email: user?.email || '',
    phone: '',
    flatNumber: null,
    block: null,
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleNumber: '',
  });

  useEffect(() => {
    // Simulate loading profile
    setTimeout(() => {
      setProfile({
        firstName: 'John',
        lastName: 'Doe',
        email: user?.email || 'john.doe@example.com',
        phone: '+91 98765 43210',
        flatNumber: 'A-301',
        block: 'A',
        emergencyContactName: 'Jane Doe',
        emergencyContactPhone: '+91 98765 43211',
        emergencyContactRelation: 'Spouse',
        vehicleMake: 'Toyota',
        vehicleModel: 'Innova',
        vehicleNumber: 'MH-01-AB-1234',
      });
      setLoading(false);
    }, 500);
  }, []);

  const handleSave = () => {
    Alert.alert('Success', 'Profile updated successfully');
    setEditing(false);
  };

  const renderField = (label: string, value: string | null | undefined, key: keyof UserProfile, placeholder: string) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {editing ? (
        <TextInput
          style={styles.textInput}
          value={profile[key] || ''}
          onChangeText={(text) => setProfile({ ...profile, [key]: text })}
          placeholder={placeholder}
        />
      ) : (
        <Text style={styles.fieldValue}>{value || '-'}</Text>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => setEditing(!editing)}
        >
          <Text style={styles.editButtonText}>
            {editing ? 'Cancel' : 'Edit'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Information</Text>
        {renderField('First Name', profile.firstName, 'firstName', 'Enter first name')}
        {renderField('Last Name', profile.lastName, 'lastName', 'Enter last name')}
        {renderField('Email', profile.email, 'email', 'Email address')}
        {renderField('Phone', profile.phone, 'phone', 'Enter phone number')}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Address</Text>
        <View style={styles.fieldContainer}>
          <Text style={styles.fieldLabel}>Flat Number</Text>
          <Text style={styles.fieldValue}>{profile.flatNumber || '-'}</Text>
        </View>
        <View style={styles.fieldContainer}>
          <Text style={styles.fieldLabel}>Block</Text>
          <Text style={styles.fieldValue}>{profile.block || '-'}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Emergency Contact</Text>
        {renderField('Name', profile.emergencyContactName, 'emergencyContactName', 'Contact name')}
        {renderField('Phone', profile.emergencyContactPhone, 'emergencyContactPhone', 'Contact phone')}
        {renderField('Relation', profile.emergencyContactRelation, 'emergencyContactRelation', 'Relation')}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Vehicle</Text>
        {renderField('Make', profile.vehicleMake, 'vehicleMake', 'Vehicle make')}
        {renderField('Model', profile.vehicleModel, 'vehicleModel', 'Vehicle model')}
        {renderField('Number', profile.vehicleNumber, 'vehicleNumber', 'Vehicle number')}
      </View>

      {editing && (
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
        >
          <Text style={styles.saveButtonText}>Save Changes</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  editButton: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  editButtonText: {
    color: '#fff',
    fontWeight: '500',
  },
  section: {
    backgroundColor: '#fff',
    marginTop: 10,
    padding: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4b5563',
    marginBottom: 15,
  },
  fieldContainer: {
    marginBottom: 15,
  },
  fieldLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 5,
  },
  fieldValue: {
    fontSize: 16,
    color: '#1f2937',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 6,
    padding: 10,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  saveButton: {
    backgroundColor: '#4F46E5',
    margin: 20,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
