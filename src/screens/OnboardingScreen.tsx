import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, SafeAreaView, KeyboardAvoidingView, Platform, ScrollView, Image, Alert, ActivityIndicator } from 'react-native';
import { ShoppingBag, Store, ChevronRight, ChevronLeft, Camera } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAppStore } from '../store/useAppStore';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../config/firebase';

export default function OnboardingScreen({ route }: any) {
  const { user, setUser, setActiveRole } = useAppStore();
  
  const [isSellerChoice, setIsSellerChoice] = useState(false);
  const [step, setStep] = useState(1); 
  const [loading, setLoading] = useState(false);

  // Form Fields
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [barangay, setBarangay] = useState(user?.barangay || 'Tisa'); 
  const [storeName, setStoreName] = useState(user?.storeName || '');
  const [description, setDescription] = useState(user?.description || '');
  const [image, setImage] = useState<string | null>(user?.imageUrl || null);

  useEffect(() => {
    if (route.params?.addingSeller) {
      setIsSellerChoice(true);
      setStep(2);
    }
  }, [route.params]);

  // --- FREE IMAGE PICKER (BASE64) ---
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.3, // Reduced quality to keep Firestore document under 1MB
      base64: true, // Crucial for no-paid storage
    });

    if (!result.canceled) {
      // Create the Base64 Data URI string
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setImage(base64Image);
    }
  };

  const handleFinish = async () => {
    if (!name || !username || (isSellerChoice && (!storeName || !image))) {
      Alert.alert("Kulang pa!", "Palihug pun-a ang tanang fields.");
      return;
    }

    setLoading(true);
    try {
      const userData = {
        uid: auth.currentUser?.uid,
        name: name.trim(),
        username: username.toLowerCase().trim(),
        barangay: barangay.trim(),
        // Profile Flags
        hasBuyerProfile: true, 
        hasSellerProfile: isSellerChoice ? true : (user?.hasSellerProfile || false),
        activeRole: isSellerChoice ? 'seller' : 'buyer',
        // Seller Details (Saved directly as Base64 string)
        storeName: isSellerChoice ? storeName.trim() : (user?.storeName || null),
        description: isSellerChoice ? description.trim() : (user?.description || null),
        imageUrl: image, // No longer a URL, now the actual image data
        isOpen: true,
        updatedAt: serverTimestamp(),
      };

      if (auth.currentUser) {
        // Save everything to Firestore (Free Tier)
        await setDoc(doc(db, 'users', auth.currentUser.uid), userData, { merge: true });
        
        // Sync to App State
        setUser(userData);
        setActiveRole(userData.activeRole as 'buyer' | 'seller');
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Adunay sayop sa pag-save.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-sukiLight">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1">
        <ScrollView className="flex-1 px-8 py-6" showsVerticalScrollIndicator={false}>
          
          {/* Header */}
          <View className="h-10 mb-4 justify-center">
            {step === 2 && !route.params?.addingSeller && (
              <TouchableOpacity onPress={() => setStep(1)} className="flex-row items-center">
                <ChevronLeft size={20} color="#008B8B" />
                <Text className="text-islandTeal font-suki-bold ml-1">Go Back</Text>
              </TouchableOpacity>
            )}
          </View>

          <Text className="text-4xl font-suki-bold text-islandTeal mb-2">SukiGo</Text>
          <Text className="text-gray-500 font-suki-reg mb-10">
            {step === 1 ? "Choose your role in the neighborhood" : "Set up your profile details"}
          </Text>

          {step === 1 ? (
             <View className="space-y-4">
                <TouchableOpacity 
                  onPress={() => setIsSellerChoice(false)} 
                  className={`p-6 rounded-[32px] border-2 ${!isSellerChoice ? 'bg-white border-islandTeal shadow-sm' : 'bg-gray-100 border-transparent'}`}
                >
                    <ShoppingBag size={32} color={!isSellerChoice ? "#008B8B" : "#A0AEC0"} />
                    <Text className={`text-xl font-suki-bold mt-4 ${!isSellerChoice ? 'text-sukiDark' : 'text-gray-400'}`}>I am a Buyer</Text>
                    <Text className="text-gray-500 text-xs font-suki-reg">I want to order from my suki.</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => setIsSellerChoice(true)} 
                  className={`p-6 rounded-[32px] border-2 ${isSellerChoice ? 'bg-white border-goldenMango shadow-sm' : 'bg-gray-100 border-transparent'}`}
                >
                    <Store size={32} color={isSellerChoice ? "#FFB000" : "#A0AEC0"} />
                    <Text className={`text-xl font-suki-bold mt-4 ${isSellerChoice ? 'text-sukiDark' : 'text-gray-400'}`}>I am a Seller</Text>
                    <Text className="text-gray-500 text-xs font-suki-reg">I want to digitize my tindahan.</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => setStep(2)} 
                  className="bg-islandTeal p-5 rounded-2xl mt-6 items-center shadow-lg"
                >
                    <Text className="text-white font-suki-bold text-lg">Next Step</Text>
                </TouchableOpacity>
             </View>
          ) : (
            <View className="space-y-5 pb-20">
              <View>
                <Text className="text-[10px] font-suki-bold text-gray-400 mb-2 uppercase tracking-widest ml-1">Your Real Name</Text>
                <TextInput placeholder="Juan Dela Cruz" className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm font-suki-reg" value={name} onChangeText={setName} />
              </View>

              <View>
                <Text className="text-[10px] font-suki-bold text-gray-400 mb-2 uppercase tracking-widest ml-1">Username</Text>
                <TextInput placeholder="juan_suki24" className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm font-suki-reg" value={username} onChangeText={setUsername} autoCapitalize="none" />
              </View>

              {/* Seller Specific Fields */}
              {isSellerChoice && (
                <View className="space-y-5 mt-4 pt-4 border-t border-gray-200">
                  <Text className="font-suki-bold text-islandTeal uppercase text-xs tracking-widest">Store Setup</Text>
                  
                  <TouchableOpacity onPress={pickImage} className="w-full h-44 bg-gray-200 rounded-[32px] justify-center items-center overflow-hidden border-2 border-dashed border-gray-300">
                    {image ? <Image source={{uri: image}} className="w-full h-full" /> : (
                      <View className="items-center">
                        <Camera size={30} color="#A0AEC0" />
                        <Text className="text-gray-400 text-[10px] mt-2 uppercase font-suki-bold text-center">Tap to upload{"\n"}Storefront Photo</Text>
                      </View>
                    )}
                  </TouchableOpacity>

                  <View>
                    <Text className="text-[10px] font-suki-bold text-gray-400 mb-2 uppercase tracking-widest ml-1">Store Name</Text>
                    <TextInput placeholder="Nanay's Hot Pandesal" className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm font-suki-reg" value={storeName} onChangeText={setStoreName} />
                  </View>

                  <View>
                    <Text className="text-[10px] font-suki-bold text-gray-400 mb-2 uppercase tracking-widest ml-1">Store Description</Text>
                    <TextInput placeholder="Lami ug init nga tinapay!" className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm font-suki-reg" multiline value={description} onChangeText={setDescription} />
                  </View>
                </View>
              )}

              <TouchableOpacity 
                onPress={handleFinish} 
                disabled={loading} 
                className={`p-5 rounded-2xl mt-10 items-center shadow-lg ${isSellerChoice ? 'bg-goldenMango' : 'bg-islandTeal'}`}
              >
                 {loading ? <ActivityIndicator color="white" /> : (
                   <Text className="text-white font-suki-bold text-lg">Finish Onboarding</Text>
                 )}
              </TouchableOpacity>
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}