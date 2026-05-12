import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, SafeAreaView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { ChevronLeft, Store, Clock, CheckCircle2, Truck, Package, Hourglass, MessageCircle } from 'lucide-react-native';
import { db, auth } from '../config/firebase';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';

const STATUS_CONFIG: any = {
  pending: { label: 'PENDING', color: 'text-orange-600', bgColor: 'bg-orange-100', icon: Hourglass },
  preparing: { label: 'PREPARING', color: 'text-blue-600', bgColor: 'bg-blue-100', icon: Package },
  delivering: { label: 'ON THE WAY', color: 'text-purple-600', bgColor: 'bg-purple-100', icon: Truck },
  completed: { label: 'DELIVERED', color: 'text-green-600', bgColor: 'bg-green-100', icon: CheckCircle2 },
};

export default function MyOrdersScreen({ navigation }: any) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;

    // Fetch orders where THIS user is the buyer
    const q = query(
      collection(db, 'orders'),
      where('buyerId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
        console.log("Error fetching orders:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-sukiLight">
      {/* Header */}
      <View className="flex-row items-center px-6 py-4 bg-white border-b border-gray-100">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#2D3748" />
        </TouchableOpacity>
        <Text className="text-xl font-suki-bold text-sukiDark ml-4">My Orders</Text>
      </View>

      <ScrollView className="flex-1 px-6 pt-6" showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator color="#008B8B" className="mt-20" />
        ) : orders.length === 0 ? (
          <View className="items-center mt-20">
             <Package size={48} color="#CBD5E0" />
             <Text className="text-gray-400 font-inter mt-4 text-center">Wala pa kay order, suki!{"\n"}Place your first order now.</Text>
          </View>
        ) : (
          orders.map((order) => {
            const status = order.status || 'pending';
            const config = STATUS_CONFIG[status];
            const StatusIcon = config.icon;

            return (
              <View key={order.id} className="bg-white p-6 rounded-[32px] mb-4 shadow-sm border border-gray-100">
                {/* Header: Store Name & Status */}
                <View className="flex-row justify-between items-start mb-4">
                  <View className="flex-1 mr-2">
                    <View className="flex-row items-center mb-1">
                        <Store size={14} color="#008B8B" />
                        <Text className="text-[10px] font-suki-bold text-islandTeal ml-1 uppercase tracking-widest">Store</Text>
                    </View>
                    <Text className="font-suki-bold text-sukiDark text-lg">{order.storeName}</Text>
                  </View>
                  <View className={`flex-row items-center px-3 py-1.5 rounded-full ${config.bgColor}`}>
                    <StatusIcon size={12} color="currentColor" className={config.color} />
                    <Text className={`font-suki-bold text-[10px] ml-1.5 ${config.color}`}>
                      {config.label}
                    </Text>
                  </View>
                </View>

                {/* Items Summary (Stabilized sorting) */}
                <View className="bg-gray-50 p-4 rounded-2xl mb-4">
                  {Object.entries(order.items)
                    .sort((a: any, b: any) => a[1].name.localeCompare(b[1].name))
                    .map(([itemId, item]: [string, any]) => (
                      <View key={itemId} className="flex-row justify-between mb-1">
                        <Text className="text-xs text-gray-500 font-inter">{item.qty}x {item.name}</Text>
                        <Text className="text-xs font-suki-bold text-gray-400">₱{item.price * item.qty}</Text>
                      </View>
                    ))}
                  <View className="border-t border-gray-200 mt-2 pt-2 flex-row justify-between">
                     <Text className="text-xs font-suki-bold text-sukiDark">Total Amount</Text>
                     <Text className="text-sm font-suki-bold text-islandTeal">₱{order.total}</Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <View className="flex-row items-center space-x-2">
                  <TouchableOpacity 
                    onPress={() => navigation.navigate('Chat', { storeName: order.storeName, storeId: order.sellerId })}
                    className="flex-1 bg-islandTeal/10 flex-row items-center justify-center py-3 rounded-2xl"
                  >
                    <MessageCircle size={18} color="#008B8B" />
                    <Text className="text-islandTeal font-suki-bold ml-2 text-xs">Chat Suki</Text>
                  </TouchableOpacity>
                  
                  <View className="flex-row items-center bg-gray-100 px-4 py-3 rounded-2xl">
                     <Clock size={14} color="#A0AEC0" />
                     <Text className="text-[10px] text-gray-500 ml-2 font-inter">
                       {order.createdAt?.toDate().toLocaleDateString()}
                     </Text>
                  </View>
                </View>
              </View>
            );
          })
        )}
        <View className="h-24" />
      </ScrollView>
    </SafeAreaView>
  );
}