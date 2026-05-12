import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Image, TouchableOpacity, SafeAreaView, ActivityIndicator, TextInput } from 'react-native';
import { ChevronLeft, MessageCircle, ShoppingBag, Plus, Minus, Package } from 'lucide-react-native';
import { db, auth } from '../config/firebase';
import { collection, onSnapshot, query, where, doc, getDoc } from 'firebase/firestore';
import StampCard from '../component/StampCard';

export default function StoreProfileScreen({ route, navigation }: any) {
  const { store } = route.params;
  const [liveStoreStatus, setLiveStoreStatus] = useState(store.isOpen); 
  const [products, setProducts] = useState<any[]>([]);
  const [cart, setCart] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [stampCount, setStampCount] = useState(0);

  useEffect(() => {
  const fetchStamps = async () => {
    if (!auth.currentUser) return;
    const stampRef = doc(db, 'loyalty', `${auth.currentUser.uid}_${store.id}`);
    const snap = await getDoc(stampRef);
    if (snap.exists()) {
      setStampCount(snap.data().count || 0);
    }
  };
  fetchStamps();
  }, []);

  useEffect(() => {
    // Only fetch items that are NOT hidden by the seller
    const storeRef = doc(db, 'users', store.id);
    const unsubscribeStatus = onSnapshot(storeRef, (doc) => {
      if (doc.exists()) {
        setLiveStoreStatus(doc.data().isOpen);
      }
    });
    const q = query(collection(db, 'users', store.id, 'products'), where('isHidden', '==', false));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const updateCart = (id: string, delta: number, name: string, price: number) => {
    setCart((prev: any) => {
      const currentQty = prev[id]?.qty || 0;
      const newQty = Math.max(0, currentQty + delta);
      if (newQty === 0) {
        const { [id]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [id]: { qty: newQty, name, price } };
    });
  };

  // FIXED LINE HERE
    const totalItems = Object.values(cart).reduce((sum: number, item: any) => 
    sum + (item?.qty || 0), 0
    );

    const totalPrice = Object.values(cart).reduce((sum: number, item: any) => 
    sum + ((item?.price || 0) * (item?.qty || 0)), 0
    );

  return (
    <View className="flex-1 bg-sukiLight">
      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        {/* Store Banner */}
        <View className="h-72 w-full">
            <Image source={{ uri: store.imageUrl || 'https://via.placeholder.com/400x300' }} className="w-full h-full bg-gray-200" />
            <TouchableOpacity 
            onPress={() => navigation.goBack()}
            className="absolute top-12 left-6 bg-white/90 p-3 rounded-full shadow-md"
            >
            <ChevronLeft size={24} color="black" />
            </TouchableOpacity>
        </View>

        <View className="p-8 bg-sukiLight -mt-12 rounded-t-[48px] flex-1 min-h-[500px]">
          <View className="flex-row justify-between items-start mb-2">
            <Text className="text-3xl font-suki-bold text-sukiDark flex-1">{store.storeName}</Text>
            <View className={`${liveStoreStatus ? 'bg-green-100' : 'bg-gray-100'} px-3 py-1 rounded-full`}>
                <Text className={`${liveStoreStatus ? 'text-green-700' : 'text-gray-500'} text-[10px] font-suki-bold`}>
                    {liveStoreStatus ? 'OPEN' : 'CLOSED'}
                </Text>
            </View>
          </View>
          <Text className="text-gray-500 font-inter mb-2">{store.description || "Welcome to our store, Suki!"}</Text>
          <StampCard count={stampCount} />
          <Text className="text-xl font-suki-bold mb-6 text-sukiDark tracking-tight">Our Catalog</Text>
          
          {loading ? (
             <ActivityIndicator color="#008B8B" />
          ) : products.length === 0 ? (
             <View className="items-center mt-10">
                 <Package size={40} color="#CBD5E0" />
                 <Text className="text-gray-400 mt-2">Wala pay items... (No items yet)</Text>
             </View>
          ) : (
            products.map(item => (
                <View key={item.id} className="bg-white p-5 rounded-[32px] mb-4 flex-row justify-between items-center shadow-sm border border-gray-100">
                  <View className="flex-1 mr-4">
                    <Text className="text-lg font-suki-bold text-sukiDark">{item.name}</Text>
                    <Text className="text-islandTeal font-suki-bold text-base">₱{item.price}</Text>
                    <Text className={`text-[10px] font-suki-bold mt-1 ${item.stock <= 0 ? 'text-red-500' : 'text-gray-400'}`}>
                        {item.stock <= 0 ? "SOLD OUT" : `${item.stock} in stock`}
                    </Text>
                  </View>
                  
                  {item.stock > 0 && (
                    <View className="flex-row items-center bg-gray-50 rounded-2xl p-1 border border-gray-100">
                        <TouchableOpacity 
                            onPress={() => updateCart(item.id, -1, item.name, item.price)} 
                            className="p-2 bg-white rounded-xl shadow-sm"
                        >
                            <Minus size={16} color="#008B8B" />
                        </TouchableOpacity>
                        
                        {/* MANUAL INPUT FOR QTY */}
                        <TextInput
                            keyboardType="numeric"
                            // Use optional chaining here to prevent the crash
                            value={cart[item.id]?.qty !== undefined ? String(cart[item.id].qty) : "0"}
                            onChangeText={(val) => {
                                const num = parseInt(val) || 0;
                                const cappedNum = Math.min(num, item.stock);
                                
                                setCart((prev: any) => {
                                    const newCart = { ...prev };
                                    if (cappedNum <= 0) {
                                        delete newCart[item.id]; // Remove if zero
                                    } else {
                                        newCart[item.id] = { qty: cappedNum, name: item.name, price: item.price };
                                    }
                                    return newCart;
                                });
                            }}
                            className="mx-2 w-10 text-center font-suki-bold text-lg text-sukiDark"
                        />

                        <TouchableOpacity 
                            onPress={() => updateCart(item.id, 1, item.name, item.price)} 
                            disabled={(cart[item.id]?.qty || 0) >= item.stock}
                            className={`p-2 bg-white rounded-xl shadow-sm ${(cart[item.id]?.qty || 0) >= item.stock ? 'opacity-20' : 'opacity-100'}`}
                        >
                            <Plus size={16} color="#008B8B" />
                        </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
          )}
        </View>
      </ScrollView>

      {/* STICKY FOOTER */}
      <View className="p-6 bg-white border-t border-gray-100 shadow-2xl flex-row items-center space-x-4">
        <TouchableOpacity 
          onPress={() => navigation.navigate('Chat', { storeName: store.storeName, storeId: store.id })}
          className="bg-gray-100 p-5 rounded-3xl"
        >
          <MessageCircle size={28} color="#008B8B" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          disabled={totalItems === 0}
          onPress={() => navigation.navigate('OrderSummary', { cart, store, totalPrice })}
          className={`flex-1 flex-row items-center justify-center p-5 rounded-3xl shadow-lg ${totalItems > 0 ? 'bg-islandTeal' : 'bg-gray-300'}`}
        >
          <ShoppingBag size={22} color="white" />
          <View className="ml-3 items-start">
             <Text className="text-white font-suki-bold text-lg">Order Now</Text>
             {totalItems > 0 && <Text className="text-white/80 text-[10px] font-inter">{totalItems} items • ₱{totalPrice}</Text>}
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}