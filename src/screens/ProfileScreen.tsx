import React, { useState } from 'react';
import { 
  View, Text, TouchableOpacity, SafeAreaView, ScrollView, 
  Image, Alert, Modal, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator 
} from 'react-native';
import { 
  User, Mail, MapPin, LogOut, ChevronRight, RefreshCw, 
  Edit3, Camera, X, Check 
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAppStore } from '../store/useAppStore';
import { auth, db } from '../config/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { getDistance } from '../utils/geo';

export default function ProfileScreen({ navigation }: any) {
  const { user, activeRole, setActiveRole, setUser } = useAppStore();
  
  // Modal & Loading States
  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Form States (Initialized with current user data)
  const [tempName, setTempName] = useState(user?.name || '');
  const [tempUsername, setTempUsername] = useState(user?.username || '');
  const [tempBarangay, setTempBarangay] = useState(user?.barangay || '');
  const [tempImage, setTempImage] = useState(user?.imageUrl || null);

  // --- IMAGE PICKER ---
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.3, 
      base64: true,
    });

    if (!result.canceled) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setTempImage(base64Image);
    }
  };

  // --- SAVE LOGIC ---
  const handleSaveProfile = async () => {
    if (!tempName || !tempUsername) {
      Alert.alert("Ops!", "Ayaw kalimti ang imong pangalan ug username.");
      return;
    }

    setIsSaving(true);
    try {

      const updatedData = {
        name: tempName.trim(),
        username: tempUsername.toLowerCase().trim(),
        barangay: tempBarangay.trim(),
        imageUrl: tempImage,
        latitude: tempLocation.latitude,
        longitude: tempLocation.longitude,
        address: tempLocation.address,
      };

      const userRef = doc(db, 'users', auth.currentUser!.uid);
      await updateDoc(userRef, updatedData);

      setUser({ ...user, ...updatedData });
      setEditModalVisible(false);
      Alert.alert("SukiGo", "Profile updated successfully!");
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Could not update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  // --- ROLE SWITCHER ---
  const handleRoleSwitch = async () => {
    const targetRole = activeRole === 'buyer' ? 'seller' : 'buyer';
    const alreadyASeller = user?.hasSellerProfile || (user?.storeName && user?.storeName !== "");

    if (targetRole === 'seller' && !alreadyASeller) {
      Alert.alert(
        "Create Seller Profile",
        "Gusto ka mo-baligya? You'll need to set up your store details.",
        [{ text: "Dili lang", style: "cancel" },
         { text: "Sige, Go!", onPress: () => navigation.navigate('Onboarding', { addingSeller: true }) }]
      );
      return;
    }

    try {
      const userRef = doc(db, 'users', auth.currentUser!.uid);
      await updateDoc(userRef, { activeRole: targetRole });
      setActiveRole(targetRole);
    } catch (e) { Alert.alert("Error", "Could not switch."); }
  };

  // --- MARKER POSITION ---
  const [tempLocation, setTempLocation] = useState({
  latitude: user?.latitude || 10.3157, // Default Cebu City
  longitude: user?.longitude || 123.8854,
  address: user?.address || ''
});

const detectLocation = async () => {
  let { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return Alert.alert("Permission denied");

  let loc = await Location.getCurrentPositionAsync({});
  const newCoords = {
    latitude: loc.coords.latitude,
    longitude: loc.coords.longitude
  };
  
  // Reverse Geocode (Get Address Name)
  let addressRes = await Location.reverseGeocodeAsync(newCoords);
  let addr = addressRes[0];
  let fullAddr = `${addr.name || ''} ${addr.street || ''}, ${addr.district || addr.city}`;

  setTempLocation({ ...newCoords, address: fullAddr });
};

  return (
    <SafeAreaView className="flex-1 bg-sukiLight">
      <ScrollView className="flex-1 px-6 pt-6" showsVerticalScrollIndicator={false}>
        
        {/* HEADER & EDIT TRIGGER */}
        <View className="items-center mb-8">
          <View className="relative">
            <View className="w-28 h-28 bg-islandTeal rounded-full items-center justify-center border-4 border-white shadow-md overflow-hidden">
               {user?.imageUrl ? <Image source={{uri: user.imageUrl}} className="w-full h-full" /> : <User size={45} color="white" />}
            </View>
            <TouchableOpacity 
              onPress={() => setEditModalVisible(true)}
              className="absolute bottom-0 right-0 bg-goldenMango p-2 rounded-full border-2 border-white shadow-sm"
            >
              <Edit3 size={16} color="white" />
            </TouchableOpacity>
          </View>
          <Text className="text-2xl font-suki-bold text-sukiDark mt-4">{user?.name}</Text>
          <Text className="text-gray-400 font-suki-reg">@{user?.username}</Text>
        </View>

        {/* MAP VIEWER */}
        <View className="mt-4">
          <Text className="text-[10px] font-suki-bold text-gray-400 uppercase mb-2">Pin Your Location</Text>
          <View className="h-48 w-full rounded-2xl overflow-hidden border border-gray-100">
            <MapView
              className="w-full h-full"
              region={{
                latitude: tempLocation.latitude,
                longitude: tempLocation.longitude,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005,
              }}
              onRegionChangeComplete={(region) => {
                setTempLocation(prev => ({ ...prev, latitude: region.latitude, longitude: region.longitude }));
              }}
            >
              <Marker coordinate={{ latitude: tempLocation.latitude, longitude: tempLocation.longitude }} />
            </MapView>
          </View>
          
          <TouchableOpacity 
            onPress={detectLocation}
            className="mt-2 bg-islandTeal/10 p-3 rounded-xl flex-row items-center justify-center"
          >
            <MapPin size={16} color="#008B8B" />
            <Text className="text-islandTeal font-suki-bold ml-2 text-xs">Detect My GPS</Text>
          </TouchableOpacity>
          
          <Text className="text-[10px] text-gray-400 italic mt-2 text-center">{tempLocation.address}</Text>
        </View>

        {/* ACCOUNT DETAILS CARD */}
        <View className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 mb-6">
          <Text className="text-[10px] font-suki-bold text-gray-400 uppercase tracking-widest mb-4">Profile Info</Text>
          
          <View className="flex-row items-center mb-5">
             <Mail size={18} color="#A0AEC0" />
             <View className="ml-4 flex-1">
                <Text className="text-[10px] text-gray-400 uppercase font-suki-bold">Email</Text>
                <Text className="font-suki-reg text-sukiDark">{auth.currentUser?.email}</Text>
             </View>
          </View>

          <View className="flex-row items-center">
             <MapPin size={18} color="#A0AEC0" />
             <View className="ml-4 flex-1">
                <Text className="text-[10px] text-gray-400 uppercase font-suki-bold">Location</Text>
                <Text className="font-suki-reg text-sukiDark">{user?.barangay || "Cebu City"}</Text>
             </View>
          </View>
        </View>

        {/* ROLE SWITCHER */}
        <TouchableOpacity 
          onPress={handleRoleSwitch}
          activeOpacity={0.8}
          className={`p-6 rounded-[32px] flex-row items-center justify-between shadow-md mb-6 ${activeRole === 'buyer' ? 'bg-goldenMango' : 'bg-islandTeal'}`}
        >
          <View className="flex-row items-center">
            <RefreshCw size={24} color="white" />
            <View className="ml-4">
               <Text className="text-white font-suki-bold text-lg">Switch to {activeRole === 'buyer' ? 'Seller' : 'Buyer'}</Text>
               <Text className="text-white/70 text-[10px] uppercase font-suki-bold">Mode: {activeRole.toUpperCase()}</Text>
            </View>
          </View>
          <ChevronRight size={20} color="white" />
        </TouchableOpacity>

        {/* LOGOUT */}
        <TouchableOpacity onPress={() => auth.signOut()} className="bg-red-50 p-5 rounded-[24px] flex-row items-center justify-center border border-red-100 mb-10">
          <LogOut size={20} color="#E53E3E" />
          <Text className="text-red-600 font-suki-bold ml-3">Log Out</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* --- EDIT ACCOUNT MODAL --- */}
      <Modal visible={isEditModalVisible} animationType="slide" transparent={true}>
        <View className="flex-1 bg-black/50 justify-end">
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
            <View className="bg-sukiLight rounded-t-[40px] p-8 pb-12 shadow-2xl">
              
              {/* Modal Header */}
              <View className="flex-row justify-between items-center mb-8">
                <Text className="text-2xl font-suki-bold text-sukiDark">Edit Account</Text>
                <TouchableOpacity onPress={() => setEditModalVisible(false)} className="bg-gray-200 p-2 rounded-full">
                  <X size={20} color="#2D3748" />
                </TouchableOpacity>
              </View>

              {/* Edit Image */}
              <View className="items-center mb-8">
                <TouchableOpacity onPress={pickImage} className="relative">
                  <View className="w-24 h-24 bg-gray-200 rounded-full items-center justify-center border-2 border-islandTeal overflow-hidden">
                    {tempImage ? <Image source={{uri: tempImage}} className="w-full h-full" /> : <User size={40} color="#A0AEC0" />}
                  </View>
                  <View className="absolute bottom-0 right-0 bg-islandTeal p-2 rounded-full border-2 border-white">
                    <Camera size={14} color="white" />
                  </View>
                </TouchableOpacity>
                <Text className="text-[10px] font-suki-bold text-islandTeal mt-2 uppercase tracking-widest">Change Photo</Text>
              </View>

              {/* Form Fields */}
              <View className="space-y-4">
                <View>
                  <Text className="text-[10px] font-suki-bold text-gray-400 uppercase mb-2 ml-1">Display Name</Text>
                  <TextInput 
                    className="bg-white p-4 rounded-2xl border border-gray-100 font-suki-reg text-sukiDark"
                    value={tempName} onChangeText={setTempName} placeholder="Enter name"
                  />
                </View>

                <View>
                  <Text className="text-[10px] font-suki-bold text-gray-400 uppercase mb-2 ml-1">Username</Text>
                  <TextInput 
                    className="bg-white p-4 rounded-2xl border border-gray-100 font-suki-reg text-sukiDark"
                    value={tempUsername} onChangeText={setTempUsername} autoCapitalize="none" placeholder="Enter username"
                  />
                </View>

                <View>
                  <Text className="text-[10px] font-suki-bold text-gray-400 uppercase mb-2 ml-1">Barangay / Location</Text>
                  <TextInput 
                    className="bg-white p-4 rounded-2xl border border-gray-100 font-suki-reg text-sukiDark"
                    value={tempBarangay} onChangeText={setTempBarangay} placeholder="e.g. Tisa, Mabolo..."
                  />
                </View>
              </View>

              {/* Save Button */}
              <TouchableOpacity 
                onPress={handleSaveProfile}
                disabled={isSaving}
                className="bg-islandTeal p-5 rounded-3xl mt-10 flex-row items-center justify-center shadow-lg"
              >
                {isSaving ? <ActivityIndicator color="white" /> : (
                  <>
                    <Check size={20} color="white" />
                    <Text className="text-white font-suki-bold text-lg ml-2">Save Changes</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}