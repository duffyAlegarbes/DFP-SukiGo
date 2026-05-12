import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, SafeAreaView, TextInput, Alert, ActivityIndicator } from 'react-native';
import { ChevronLeft, MapPin, Wallet, Truck, CheckCircle, PackageCheck } from 'lucide-react-native';
import { db, auth } from '../config/firebase';
import { collection, addDoc, serverTimestamp, doc, increment, updateDoc } from 'firebase/firestore';
import { useAppStore } from '../store/useAppStore';

export default function OrderSummaryScreen({ route, navigation }: any) {
  const { cart, store, totalPrice } = route.params;
  const { user } = useAppStore();

  const [deliveryMethod, setDeliveryMethod] = useState('delivery'); // 'delivery' or 'pickup'
  const [paymentMethod, setPaymentMethod] = useState('cod'); // 'cod' or 'qr'
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const cartItems = Object.values(cart);

  const handleConfirmOrder = async () => {
    setLoading(true);
    try {
      // 1. Create the Order Record in a new 'orders' collection
      const orderData = {
        buyerId: auth.currentUser?.uid,
        buyerName: user?.name,
        sellerId: store.id,
        storeName: store.storeName,
        items: cart,
        total: totalPrice,
        status: 'pending',
        deliveryMethod,
        paymentMethod,
        notes: notes.trim(),
        createdAt: serverTimestamp(),
      };

      const orderRef = await addDoc(collection(db, 'orders'), orderData);

      // 2. Decrement Stock in the Seller's Inventory
      for (const itemId in cart) {
        const productRef = doc(db, 'users', store.id, 'products', itemId);
        await updateDoc(productRef, {
          stock: increment(-cart[itemId].qty) // Subtracts the quantity bought
        });
      }

      // 3. Send a notification message to the Chat
      const chatId = `${auth.currentUser?.uid}_${store.id}`;
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        text: `NEW ORDER PLACED: ₱${totalPrice} via ${paymentMethod.toUpperCase()}`,
        senderId: auth.currentUser?.uid,
        type: 'order',
        orderId: orderRef.id,
        createdAt: serverTimestamp(),
      });

      setLoading(false);
      Alert.alert("Success!", "Order placed! Chat with your suki for updates.", [
        { text: "Go to Chat", onPress: () => navigation.navigate('Chat', { storeName: store.storeName, storeId: store.id }) }
      ]);
      
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Could not place order.");
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-sukiLight">
      <View className="flex-row items-center px-6 py-4 bg-white border-b border-gray-100">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#2D3748" />
        </TouchableOpacity>
        <Text className="text-xl font-suki-bold text-sukiDark ml-4">Order Summary</Text>
      </View>

      <ScrollView className="flex-1 px-6 pt-6" showsVerticalScrollIndicator={false}>
        
        {/* 1. ITEMS LIST */}
        <View className="bg-white p-6 rounded-[32px] mb-6 shadow-sm border border-gray-100">
        <Text className="text-gray-400 font-suki-bold text-[10px] uppercase tracking-widest mb-4">Your Items</Text>
        
        {/* Filter out any undefined/null items before mapping */}
        {Object.values(cart).filter(item => item !== undefined).map((item: any, index) => (
            <View key={index} className="flex-row justify-between mb-3">
            <Text className="font-inter text-sukiDark flex-1">
                {item?.qty || 0}x {item?.name || 'Unknown Item'}
            </Text>
            <Text className="font-suki-bold text-sukiDark ml-4">
                ₱{(item?.price || 0) * (item?.qty || 0)}
            </Text>
            </View>
        ))}

        <View className="border-t border-gray-100 mt-4 pt-4 flex-row justify-between">
            <Text className="text-lg font-suki-bold text-sukiDark">Total</Text>
            <Text className="text-2xl font-suki-bold text-islandTeal">₱{totalPrice}</Text>
        </View>
        </View>

        {/* 2. FULFILLMENT METHOD */}
        <Text className="text-gray-400 font-suki-bold text-[10px] uppercase tracking-widest mb-3 ml-2">Unsaon nimo pagkuha?</Text>
        <View className="flex-row space-x-3 mb-6">
           <TouchableOpacity 
            onPress={() => setDeliveryMethod('delivery')}
            className={`flex-1 p-5 rounded-3xl items-center border-2 ${deliveryMethod === 'delivery' ? 'bg-white border-islandTeal shadow-md' : 'bg-gray-100 border-transparent'}`}
           >
              <Truck size={24} color={deliveryMethod === 'delivery' ? "#008B8B" : "#A0AEC0"} />
              <Text className={`font-suki-bold mt-2 ${deliveryMethod === 'delivery' ? 'text-sukiDark' : 'text-gray-400'}`}>Ipa-deliver</Text>
           </TouchableOpacity>
           <TouchableOpacity 
            onPress={() => setDeliveryMethod('pickup')}
            className={`flex-1 p-5 rounded-3xl items-center border-2 ${deliveryMethod === 'pickup' ? 'bg-white border-islandTeal shadow-md' : 'bg-gray-100 border-transparent'}`}
           >
              <PackageCheck size={24} color={deliveryMethod === 'pickup' ? "#008B8B" : "#A0AEC0"} />
              <Text className={`font-suki-bold mt-2 ${deliveryMethod === 'pickup' ? 'text-sukiDark' : 'text-gray-400'}`}>Kuhaon lang</Text>
           </TouchableOpacity>
        </View>

        {/* 3. PAYMENT METHOD */}
        <Text className="text-gray-400 font-suki-bold text-[10px] uppercase tracking-widest mb-3 ml-2">Unsaon nimo pagbayad?</Text>
        <View className="flex-row space-x-3 mb-6">
           <TouchableOpacity 
            onPress={() => setPaymentMethod('cod')}
            className={`flex-1 p-5 rounded-3xl items-center border-2 ${paymentMethod === 'cod' ? 'bg-white border-goldenMango shadow-md' : 'bg-gray-100 border-transparent'}`}
           >
              <Wallet size={24} color={paymentMethod === 'cod' ? "#FFB000" : "#A0AEC0"} />
              <Text className={`font-suki-bold mt-2 ${paymentMethod === 'cod' ? 'text-sukiDark' : 'text-gray-400'}`}>COD</Text>
           </TouchableOpacity>
           <TouchableOpacity 
            onPress={() => setPaymentMethod('qr')}
            className={`flex-1 p-5 rounded-3xl items-center border-2 ${paymentMethod === 'qr' ? 'bg-white border-goldenMango shadow-md' : 'bg-gray-100 border-transparent'}`}
           >
              <CheckCircle size={24} color={paymentMethod === 'qr' ? "#FFB000" : "#A0AEC0"} />
              <Text className={`font-suki-bold mt-2 ${paymentMethod === 'qr' ? 'text-sukiDark' : 'text-gray-400'}`}>GCash/Maya</Text>
           </TouchableOpacity>
        </View>

        {/* 4. NOTES */}
        <View className="bg-white p-6 rounded-[32px] mb-12 shadow-sm border border-gray-100">
           <Text className="text-gray-400 font-suki-bold text-[10px] uppercase tracking-widest mb-3">Notes for Suki</Text>
           <TextInput 
            placeholder="e.g. Walay sili please, or Atbang sa simbahan..."
            className="font-inter text-sukiDark"
            multiline
            value={notes}
            onChangeText={setNotes}
           />
        </View>

        <TouchableOpacity 
          onPress={handleConfirmOrder}
          disabled={loading}
          className={`p-6 rounded-[24px] shadow-lg flex-row items-center justify-center mb-10 ${loading ? 'bg-gray-300' : 'bg-islandTeal'}`}
        >
          {loading ? <ActivityIndicator color="white" /> : (
            <>
              <Text className="text-white text-xl font-suki-bold">Confirm Order</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}