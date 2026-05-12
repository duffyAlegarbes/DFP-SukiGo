import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, TextInput, ActivityIndicator, Alert } from 'react-native';
import { getDistance } from '../utils/geo';
import { Search, MapPin, LogOut, MessageCircle } from 'lucide-react-native';
import { useAppStore } from '../store/useAppStore';
import { auth, db } from '../config/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

export default function BuyerFeedScreen({ navigation }: any) {
  const { user } = useAppStore();
  const [stores, setStores] = useState<any[]>([]);
  const [loadingStores, setLoadingStores] = useState(true);
  const [loadingLocation, setLoadingLocation] = useState(true);
  const buyerLat = user?.latitude;
  const buyerLon = user?.longitude;

  // 1. Fetch Real Stores
  useEffect(() => {
    const q = query(collection(db, 'users'), where('role', '==', 'seller'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setStores(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoadingStores(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Location Logic (Visual only for now)
  useEffect(() => {
    setTimeout(() => setLoadingLocation(false), 1500);
  }, []);

  const handleLogout = () => {
    Alert.alert("SukiGo", "Log out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log Out", style: "destructive", onPress: () => auth.signOut() }
    ]);
  };

  const nearbyStores = stores.map(store => {
  const dist = (buyerLat && store.latitude) 
    ? getDistance(buyerLat, buyerLon, store.latitude, store.longitude)
    : null;
  return { ...store, distance: dist };
})
.filter(store => {
  if (!store.distance) return true; // Show if location isn't set yet
  return store.distance <= 3.0; // THE 3KM GEOFENCE
})
.sort((a, b) => (a.distance || 0) - (b.distance || 0)); 

  return (
    <View className="flex-1 bg-sukiLight pt-14">
      {/* HEADER */}
      <View className="px-6 mb-6">
        <View className="flex-row justify-between items-start mb-4">
          <View>
            <Text className="text-gray-400 font-inter text-xs mb-1">
              Maayong adlaw, <Text className="text-islandTeal font-suki-bold">{user?.name || "Suki"}</Text>!
            </Text>
            <View className="flex-row items-center">
              <MapPin size={16} color="#008B8B" />
              <Text className="text-lg font-suki-bold text-sukiDark ml-1">
                {loadingLocation ? "Locating..." : "Cebu City"}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={handleLogout} className="bg-white p-3 rounded-full shadow-sm border border-gray-100">
            <LogOut size={20} color="#E53E3E" />
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center bg-white px-4 py-4 rounded-2xl shadow-sm border border-gray-100">
          <Search size={20} color="#A0AEC0" />  
          <TextInput placeholder="Search for Pandesal, Siomai..." className="flex-1 ml-3 font-inter text-sukiDark" />
        </View>
      </View>

      {/* FEED */}
      <ScrollView className="px-6" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center justify-between mb-4">
            <Text className="text-xl font-suki-bold text-sukiDark">Barangay Feed</Text>
            <View className="bg-goldenMango/20 px-3 py-1 rounded-full">
                <Text className="text-goldenMango font-suki-bold text-[10px]">LIVE</Text>
            </View>
        </View>
        
        {loadingStores ? (
          <ActivityIndicator color="#008B8B" className="mt-10" />
        ) : (
          stores.map((store) => (
            /* --- THE FIX: CARD REDIRECTS TO STORE PROFILE --- */
            <TouchableOpacity 
              key={store.id}
              activeOpacity={0.9}
              onPress={() => navigation.navigate('StoreProfile', { store })}
              className="bg-white rounded-[32px] mb-6 shadow-sm overflow-hidden border border-gray-100"
            >
              <Image 
                source={{ uri: store.imageUrl || 'https://via.placeholder.com/400x200' }} 
                className="w-full h-44 bg-gray-200"
              />
              
              <View className="absolute top-4 right-4 bg-white/95 px-3 py-1.5 rounded-full flex-row items-center shadow-sm">
                {/* This circle color MUST come from store.isOpen */}
                <View className={`w-2 h-2 rounded-full mr-2 ${store.isOpen ? 'bg-green-500' : 'bg-gray-300'}`} />
                <Text className="text-[10px] font-suki-bold uppercase tracking-widest text-sukiDark">
                  {store.isOpen ? 'Open Now' : 'Closed'}
                </Text>
              </View>

              <View className="p-5">
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 mr-2">
                    <Text className="text-xl font-suki-bold text-sukiDark">{store.storeName}</Text>
                    <Text className="text-gray-400 text-sm font-inter mt-0.5">{store.category || 'Local Store'}</Text>
                  </View>
                </View>

                <View className="bg-islandTeal/10 px-3 py-1 rounded-xl">
                  <Text className="text-islandTeal font-suki-bold text-[10px]">
                    {store.distance 
                      ? `${store.distance.toFixed(1)} km away` 
                      : 'Nearby'}
                  </Text>
                </View>
                
                <View className="bg-gray-50 p-3 rounded-xl mt-4 border border-gray-100">
                  <Text className="text-gray-500 text-xs italic font-inter leading-4" numberOfLines={2}>
                    " {store.description || 'Welcome suki!'} "
                  </Text>
                </View>

                <TouchableOpacity 
                  onPress={() => navigation.navigate('Chat', { 
                    storeName: store.storeName, 
                    storeId: store.id 
                  })}
                  className="mt-5 bg-islandTeal/10 flex-row items-center justify-center py-4 rounded-2xl"
                >
                  <MessageCircle size={20} color="#008B8B" />
                  <Text className="text-islandTeal font-suki-bold ml-2 text-base">Chat with Suki</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}
        <View className="h-20" />
      </ScrollView>
    </View>
  );
}