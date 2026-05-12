import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { 
  ChevronLeft, User, Clock, CheckCircle2, Truck, Package, 
  Hourglass, ChevronRight, RotateCcw, MapPin, ChevronDown, ChevronUp 
} from 'lucide-react-native';
import { db, auth } from '../config/firebase';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, addDoc, serverTimestamp, getDoc, setDoc, increment } from 'firebase/firestore';
import { useAppStore } from '../store/useAppStore';

// 1. DYNAMIC STATUS FLOW LOGIC
const getStatusFlow = (hasDelivery: boolean) => 
  hasDelivery 
    ? ['pending', 'preparing', 'delivering', 'completed'] 
    : ['pending', 'preparing', 'ready_for_pickup', 'completed'];

const STATUS_CONFIG: any = {
  pending: { label: 'PENDING', color: 'text-orange-600', bgColor: 'bg-orange-100', icon: Hourglass },
  preparing: { label: 'PREPARING', color: 'text-blue-600', bgColor: 'bg-blue-100', icon: Package },
  delivering: { label: 'ON THE WAY', color: 'text-purple-600', bgColor: 'bg-purple-100', icon: Truck },
  ready_for_pickup: { label: 'READY FOR PICK-UP', color: 'text-purple-600', bgColor: 'bg-purple-100', icon: MapPin },
  completed: { label: 'SUCCESSFUL', color: 'text-green-600', bgColor: 'bg-green-100', icon: CheckCircle2 },
};

// 2. COLLAPSIBLE CARD COMPONENT
const OrderCard = ({ order, hasDelivery, onUpdateStatus }: any) => {
  const isSuccessful = order.status === 'completed';
  // Collapse by default ONLY if successful
  const [isExpanded, setIsExpanded] = useState(!isSuccessful);
  
  const flow = getStatusFlow(hasDelivery);
  const config = STATUS_CONFIG[order.status || 'pending'];
  const StatusIcon = config.icon;
  const currentIndex = flow.indexOf(order.status || 'pending');

  return (
    <View className={`bg-white rounded-[32px] mb-4 shadow-sm border ${isSuccessful ? 'border-gray-50 opacity-80' : 'border-gray-100'}`}>
      {/* Header Area (Always Visible) */}
      <TouchableOpacity 
        onPress={() => setIsExpanded(!isExpanded)}
        activeOpacity={0.7}
        className="p-5 flex-row justify-between items-center"
      >
        <View className="flex-1">
          <Text className="text-[10px] font-suki-bold text-gray-400 uppercase tracking-tighter">Customer</Text>
          <Text className={`font-suki-bold text-lg ${isSuccessful ? 'text-gray-400' : 'text-sukiDark'}`}>
            {order.buyerName}
          </Text>
        </View>
        
        <View className="items-end">
          <View className={`flex-row items-center px-3 py-1 rounded-full ${config.bgColor}`}>
             <StatusIcon size={10} color="currentColor" className={config.color} />
             <Text className={`font-suki-bold text-[8px] ml-1 ${config.color}`}>
                {config.label}
             </Text>
          </View>
          <View className="flex-row items-center mt-1">
             <Text className="text-islandTeal font-suki-bold mr-2">₱{order.total}</Text>
             {isExpanded ? <ChevronUp size={16} color="#CBD5E0" /> : <ChevronDown size={16} color="#CBD5E0" />}
          </View>
        </View>
      </TouchableOpacity>

      {/* Expandable Section */}
      {isExpanded && (
        <View className="px-6 pb-6 border-t border-gray-50 pt-4">
          <View className="bg-gray-50 p-4 rounded-2xl mb-4">
            {Object.entries(order.items)
              .sort((a: any, b: any) => a[1].name.localeCompare(b[1].name))
              .map(([id, item]: any) => (
                <View key={id} className="flex-row justify-between mb-1">
                  <Text className="text-xs text-gray-500 font-inter">• {item.qty}x {item.name}</Text>
                  <Text className="text-[10px] font-suki-bold text-gray-400">₱{item.price * item.qty}</Text>
                </View>
            ))}

            {order.notes && order.notes.trim() !== "" && (
              <View className="mt-3 pt-3 border-t border-gray-200">
                <Text className="text-[9px] text-orange-500 font-suki-bold uppercase tracking-widest">Suki's Note</Text>
                <Text className="text-[11px] text-gray-600 font-inter italic mt-1 bg-orange-50/50 p-3 rounded-xl border-l-2 border-orange-200">
                  {order.notes.trim()}
                </Text>
              </View>
            )}
          </View>

          {/* Fulfillment Controls */}
          <View className="flex-row items-center justify-between">
             <View className="flex-row items-center">
                <Clock size={12} color="#CBD5E0" />
                <Text className="text-[10px] text-gray-400 ml-1">
                  Ordered at {order.createdAt?.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </Text>
             </View>

             <View className="flex-row items-center space-x-2">
                {/* PREVIOUS BUTTON */}
                {currentIndex > 0 && (
                  <TouchableOpacity 
                    onPress={() => onUpdateStatus(order, 'prev')}
                    className="bg-gray-100 p-3 rounded-full"
                  >
                    <RotateCcw size={16} color="#718096" />
                  </TouchableOpacity>
                )}

                {/* NEXT BUTTON */}
                {currentIndex < flow.length - 1 && (
                  <TouchableOpacity 
                    onPress={() => onUpdateStatus(order, 'next')}
                    className="bg-islandTeal p-3 rounded-full flex-row items-center px-5 shadow-sm"
                  >
                    <Text className="text-white font-suki-bold text-[10px] mr-2 uppercase">Move Next</Text>
                    <ChevronRight size={14} color="white" />
                  </TouchableOpacity>
                )}

                {/* SUCCESS INDICATOR */}
                {isSuccessful && (
                  <View className="bg-green-500 p-3 rounded-full shadow-sm">
                    <CheckCircle2 size={16} color="white" />
                  </View>
                )}
             </View>
          </View>
        </View>
      )}
    </View>
  );
};

// 3. MAIN COMPONENT
export default function SalesHistoryScreen({ navigation }: any) {
  const { user } = useAppStore();
  const [sales, setSales] = useState<any[]>([]);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(
      collection(db, 'orders'),
      where('sellerId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setSales(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  const updateStatus = async (order: any, direction: 'next' | 'prev') => {
    // Check if seller has delivery enabled to determine the flow
    const flow = getStatusFlow(user?.hasDelivery || false);
    const currentIndex = flow.indexOf(order.status || 'pending');
    let nextIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;

    if (nextIndex < 0 || nextIndex >= flow.length) return;
    const nextStatus = flow[nextIndex];

          await updateDoc(doc(db, 'orders', order.id), { status: nextStatus });

      // NEW LOGIC: If status becomes 'completed', give a stamp!
      if (nextStatus === 'completed') {
        const loyaltyId = `${order.buyerId}_${order.sellerId}`;
        const loyaltyRef = doc(db, 'loyalty', loyaltyId);
        
        // Use increment(1) but cap it at 5
        const loyaltySnap = await getDoc(loyaltyRef);
        let currentCount = loyaltySnap.exists() ? loyaltySnap.data().count : 0;
        
        if (currentCount < 5) {
            await setDoc(loyaltyRef, {
                count: increment(1),
                buyerId: order.buyerId,
                sellerId: order.sellerId,
                updatedAt: serverTimestamp()
            }, { merge: true });
        }
        
        // Notify chat about the new stamp
        await addDoc(collection(db, 'chats', loyaltyId, 'messages'), {
            text: currentCount + 1 >= 5 
                ? "🎊 CONGRATS! You just earned your 5th stamp! You have a reward waiting." 
                : `⭐ You earned a Suki Stamp! (${currentCount + 1}/5)`,
            senderId: auth.currentUser?.uid,
            type: 'notification',
            createdAt: serverTimestamp(),
        });
      }

    try {
      // 1. Update the Order document
      await updateDoc(doc(db, 'orders', order.id), { status: nextStatus });

      // 2. Send automated notification to the Chat for the Buyer
      const chatId = `${order.buyerId}_${order.sellerId}`;
      const statusLabel = STATUS_CONFIG[nextStatus].label;
      
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        text: `📦 ORDER STATUS: ${statusLabel}`,
        senderId: auth.currentUser?.uid,
        senderName: user?.storeName || user?.name,
        type: 'notification',
        createdAt: serverTimestamp(),
      });

    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Dili ma-update ang status.");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-sukiLight">
      <View className="flex-row items-center px-6 py-4 bg-white border-b border-gray-100">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#2D3748" />
        </TouchableOpacity>
        <Text className="text-xl font-suki-bold text-sukiDark ml-4">Order Manager</Text>
      </View>

      <ScrollView className="flex-1 px-6 pt-6" showsVerticalScrollIndicator={false}>
        {sales.length === 0 ? (
          <View className="mt-20 items-center">
            <Package size={48} color="#CBD5E0" />
            <Text className="text-gray-400 mt-4 font-inter italic">No orders recorded yet.</Text>
          </View>
        ) : (
          sales.map((order) => (
            <OrderCard 
              key={order.id} 
              order={order} 
              hasDelivery={user?.hasDelivery} 
              onUpdateStatus={updateStatus} 
            />
          ))
        )}
        <View className="h-24" />
      </ScrollView>
    </SafeAreaView>
  );
}