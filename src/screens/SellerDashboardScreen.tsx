import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, SafeAreaView, Alert, TextInput, Image } from 'react-native';
import { Store, TrendingUp, LogOut, MessageCircle, ChevronRight, Eye, EyeOff, ImagePlus, Package, Plus, Trash2, Truck } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAppStore } from '../store/useAppStore';
import { collection, addDoc, query, onSnapshot, doc, updateDoc, deleteDoc, where } from 'firebase/firestore';
import { db, auth } from '../config/firebase';

export default function SellerDashboardScreen({ navigation }: any) {
  const { user, setUser } = useAppStore();
  const [isOpen, setIsOpen] = useState(true);

  // --- Inventory & UI States ---
  const [inventory, setInventory] = useState<any[]>([]); // Starts empty
  const [unreadCount, setUnreadCount] = useState(0);
  const [isAdding, setIsAdding] = useState(false);
  
  // Form States
  const [newProductName, setNewProductName] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [newProductStock, setNewProductStock] = useState('');
  const [newProductImage, setNewProductImage] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<any>(null);

  // Sales States
  const [todayTotal, setTodayTotal] = useState(0);
  const [yesterdayTotal, setYesterdayTotal] = useState(0);

  // 1. Fetch Real-Time Inventory
  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, 'users', auth.currentUser.uid, 'products'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      // This pulls the unique ID and data for every item
      setInventory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  // 2. Fetch Unread Count
  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, 'chats'), where('sellerId', '==', auth.currentUser.uid));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      // Sum up all unreadCountSeller values from all chat documents
      const total = snapshot.docs.reduce((acc, d) => acc + (d.data().unreadCountSeller || 0), 0);
      setUnreadCount(total);
    });
    return () => unsubscribe();
  }, []);

  //3. Fetch Sales Totals
  useEffect(() => {
  if (!auth.currentUser) return;

  const q = query(
    collection(db, 'orders'),
    where('sellerId', '==', auth.currentUser.uid)
  );

  const unsubscribe = onSnapshot(q, (snapshot) => {
    let todaySum = 0;
    let yesterdaySum = 0;
    const now = new Date();
    const startOfToday = new Date(now.setHours(0,0,0,0));
    const startOfYesterday = new Date(new Date(startOfToday).setDate(startOfToday.getDate() - 1));

    snapshot.docs.forEach(doc => {
      const data = doc.data();
      const orderDate = data.createdAt?.toDate();
      if (orderDate >= startOfToday) {
        todaySum += data.total;
      } else if (orderDate >= startOfYesterday && orderDate < startOfToday) {
        yesterdaySum += data.total;
      }
    });

    setTodayTotal(todaySum);
    setYesterdayTotal(yesterdaySum);
  });

  return () => unsubscribe();
  }, []);

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled) setNewProductImage(result.assets[0].uri);
  };

  const saveProduct = async () => {
    if (!newProductName || !newProductPrice || !newProductStock) {
      Alert.alert("Error", "Palihug pun-a ang tanan fields.");
      return;
    }

    const productData = {
      name: newProductName,
      price: Number(newProductPrice) || 0,
      stock: Number(newProductStock) || 0,
      imageUrl: newProductImage || null,
      isHidden: editingItem ? editingItem.isHidden : false,
    };

    try {
      if (editingItem) {
        await updateDoc(doc(db, 'users', auth.currentUser!.uid, 'products', editingItem.id), productData);
        Alert.alert("SukiGo", "Product updated!");
      } else {
        await addDoc(collection(db, 'users', auth.currentUser!.uid, 'products'), {
          ...productData,
          createdAt: new Date().toISOString(),
        });
        Alert.alert("SukiGo", "Product added!");
      }
      resetForm();
    } catch (e) {
      Alert.alert("Error", "Could not save.");
    }
  };

  const resetForm = () => {
    setEditingItem(null);
    setIsAdding(false);
    setNewProductName('');
    setNewProductPrice('');
    setNewProductStock('');
    setNewProductImage(null);
  };

  const toggleVisibility = async (id: string, currentHidden: boolean) => {
    await updateDoc(doc(db, 'users', auth.currentUser!.uid, 'products', id), {
      isHidden: !currentHidden
    });
  };

  const deleteProduct = (id: string) => {
    Alert.alert("Hala!", "Sigurado ka nga papason ni nimo? (Delete item?)", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
          await deleteDoc(doc(db, 'users', auth.currentUser!.uid, 'products', id));
      }}
    ]);
  };

  const handleLogout = () => {
    Alert.alert("SukiGo", "Log out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log Out", style: "destructive", onPress: () => auth.signOut() }
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-sukiLight">
      <ScrollView className="flex-1 px-6 pt-4" showsVerticalScrollIndicator={false}>
        
        {/* HEADER */}
        <View className="flex-row justify-between items-center mb-8 mt-2">
          <View className="flex-row items-center bg-white px-4 py-2 rounded-full border border-gray-100 shadow-sm">
            <View className={`w-2 h-2 rounded-full mr-2 ${isOpen ? 'bg-green-500' : 'bg-gray-300'}`} />
            <Text className="font-suki-bold text-[10px] text-gray-500 uppercase">{isOpen ? 'Open' : 'Closed'}</Text>
            <Switch 
              value={isOpen} 
              onValueChange={async (val) => {
                setIsOpen(val); // Update local UI state immediately
                try {
                  // PERSIST TO FIRESTORE: This is what buyers see
                  const userRef = doc(db, 'users', auth.currentUser!.uid);
                  await updateDoc(userRef, { isOpen: val });
                } catch (e) {
                  console.error("Error updating status:", e);
                }
              }}
              trackColor={{ false: "#CBD5E0", true: "#008B8B" }}
            />
          </View>
          <TouchableOpacity onPress={handleLogout} className="bg-white p-3 rounded-full shadow-sm border border-gray-100">
            <LogOut size={20} color="#E53E3E" />
          </TouchableOpacity>
        </View>

        {/* BRANDING */}
        <View className="mb-6">
          <Text className="text-3xl font-suki-bold text-sukiDark">{user?.storeName || "My Tindahan"}</Text>
          <Text className="text-gray-500 font-inter text-base">Maayong adlaw, {user?.name}!</Text>
        </View>

        <View className="bg-white p-4 rounded-2xl flex-row justify-between items-center border border-gray-100 mb-6 shadow-sm">
          <View className="flex-row items-center">
            <Truck size={20} color="#008B8B" />
            <View className="ml-3">
              <Text className="font-suki-bold text-sukiDark">Offers Delivery?</Text>
              <Text className="text-[10px] text-gray-400">Can you bring items to suki?</Text>
            </View>
          </View>
          <Switch 
            value={user?.hasDelivery || false}
            onValueChange={async (val) => {
              try {
                await updateDoc(doc(db, 'users', auth.currentUser!.uid), { 
                  hasDelivery: val 
                });
                setUser({ ...user, hasDelivery: val }); 
              } catch (error) {
                Alert.alert("Error", "Could not update delivery settings.");
              }
            }}
            trackColor={{ false: "#CBD5E0", true: "#008B8B" }}
            thumbColor="white"
          />
        </View>

        {/* KITA CARD */}
        <TouchableOpacity 
          onPress={() => navigation.navigate('SalesHistory')}
          activeOpacity={0.9}
          className="bg-islandTeal p-6 rounded-[32px] shadow-lg mb-6"
        >
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-white/80 font-suki-bold uppercase tracking-widest text-[10px]">Today's Sales</Text>
            <ChevronRight size={18} color="white" />
          </View>
          <Text className="text-white text-4xl font-suki-bold">₱ {todayTotal.toLocaleString()}</Text>
          
          {/* Dynamic Bar Chart */}
          <View className="flex-row items-end h-12 space-x-4 mt-4">
            <View className="flex-1">
              <View style={{ height: (yesterdayTotal / (todayTotal + yesterdayTotal || 1)) * 40 }} className="bg-white/30 w-full rounded-t-lg" />
              <Text className="text-white/60 text-[8px] mt-1 text-center italic">Yesterday</Text>
            </View>
            <View className="flex-1">
              <View style={{ height: (todayTotal / (todayTotal + yesterdayTotal || 1)) * 40 }} className="bg-goldenMango w-full rounded-t-lg" />
              <Text className="text-white text-[8px] mt-1 font-suki-bold text-center">Today</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* INVENTORY HEADER */}
        <View className="flex-row justify-between items-center mb-4 px-2">
          <Text className="text-xl font-suki-bold text-sukiDark tracking-tight">My Inventory</Text>
          <TouchableOpacity 
            onPress={() => { resetForm(); setIsAdding(!isAdding); }} 
            className="bg-islandTeal/10 px-4 py-2 rounded-full"
          >
             <Text className="text-islandTeal font-suki-bold text-xs">{isAdding ? "Cancel" : "+ Add Item"}</Text>
          </TouchableOpacity>
        </View>

        {/* ADD / EDIT PRODUCT FORM */}
        {isAdding && (
          <View className="bg-white p-5 rounded-[32px] mb-8 border border-islandTeal/20 shadow-xl">
            <TouchableOpacity onPress={pickImage} className="w-full h-32 bg-gray-50 rounded-2xl mb-4 border-2 border-dashed border-gray-200 justify-center items-center overflow-hidden">
               {newProductImage ? <Image source={{uri: newProductImage}} className="w-full h-full" /> : <ImagePlus size={24} color="#CBD5E0" />}
            </TouchableOpacity>
            <TextInput placeholder="Item Name" className="bg-gray-50 p-4 rounded-xl mb-3 font-inter" value={newProductName} onChangeText={setNewProductName} />
            <View className="flex-row space-x-3 mb-4">
              <TextInput placeholder="Price ₱" keyboardType="numeric" className="flex-1 bg-gray-50 p-4 rounded-xl font-inter" value={newProductPrice} onChangeText={setNewProductPrice} />
              <TextInput placeholder="Stock" keyboardType="numeric" className="flex-1 bg-gray-50 p-4 rounded-xl font-inter" value={newProductStock} onChangeText={setNewProductStock} />
            </View>
            <TouchableOpacity onPress={saveProduct} className="bg-islandTeal p-4 rounded-2xl items-center shadow-md">
               <Text className="text-white font-suki-bold">{editingItem ? "Update Details" : "Publish to Store"}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* SINGLE PRODUCT LIST LOOP */}
        {inventory.length === 0 ? (
          <Text className="text-center text-gray-400 mt-4 font-inter">No items found. Add your first product!</Text>
        ) : (
          inventory.map((item) => (
            <View key={item.id} className={`bg-white p-4 rounded-[24px] mb-3 flex-row items-center border border-gray-100 shadow-sm ${item.isHidden ? 'opacity-40' : 'opacity-100'}`}>
              <View className="w-12 h-12 bg-gray-100 rounded-xl mr-4 overflow-hidden items-center justify-center">
                {item.imageUrl ? <Image source={{uri: item.imageUrl}} className="w-full h-full" /> : <Package size={20} color="#A0AEC0" />}
              </View>
              
              <View className="flex-1">
                <Text className="text-base font-suki-bold text-sukiDark">{item.name}</Text>
                <Text className="text-islandTeal font-suki-bold text-xs">₱{item.price}</Text>
                <View className="flex-row items-center mt-1">
                  <Text className={`text-[9px] font-suki-bold px-2 py-0.5 rounded-full ${item.stock <= 0 ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500'}`}>
                     {item.stock <= 0 ? "OUT OF STOCK" : `${item.stock} LEFT`}
                  </Text>
                  {item.isHidden && <Text className="text-[9px] font-suki-bold px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 ml-1">HIDDEN</Text>}
                </View>
              </View>

              <View className="flex-row items-center">
                  <TouchableOpacity 
                    onPress={() => {
                        setEditingItem(item);
                        setNewProductName(item.name || '');
                        setNewProductPrice(item.price ? item.price.toString() : ''); 
                        setNewProductStock(item.stock ? item.stock.toString() : ''); 
                        setNewProductImage(item.imageUrl || null);
                        setIsAdding(true);
                    }}
                    className="p-2 bg-gray-50 rounded-lg ml-2"
                  >
                      <Text className="text-islandTeal font-suki-bold text-[10px]">EDIT</Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => toggleVisibility(item.id, !!item.isHidden)} className="p-2 ml-1">
                      {item.isHidden ? <EyeOff size={18} color="#A0AEC0" /> : <Eye size={18} color="#008B8B" />}
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => deleteProduct(item.id)} className="p-2 ml-1">
                      <Trash2 size={18} color="#E53E3E" />
                  </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <View className="h-24" />
      </ScrollView>
    </SafeAreaView>
  );
}