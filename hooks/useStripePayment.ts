import { Alert } from 'react-native';
import { useStripe } from '@stripe/stripe-react-native';
import { createPaymentIntent, addWallet } from '@/src/api/api';

export function useStripePayment() {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const payWithStripe = async ({ amount, userId, wallet }: { amount: number; userId: string; wallet?: boolean }) => {
    try {
      const clientSecret = await createPaymentIntent(amount);

      const { error: initError } = await initPaymentSheet({
        paymentIntentClientSecret: clientSecret,
        merchantDisplayName: 'Tiffinly',
        allowsDelayedPaymentMethods: true,
      });

      if (initError) {
        Alert.alert('Payment Error', initError.message);
        return false;
      }

      const { error: paymentError } = await presentPaymentSheet();

      if (paymentError) {
        if (paymentError.code !== 'Canceled') {
          Alert.alert('Payment Failed', paymentError.message);
        }
        return false;
      }

      if (wallet) {
        await addWallet(userId, amount);
      }

      return true;
    } catch (error: any) {
      Alert.alert('Payment Error', error.message || 'Something went wrong');
      return false;
    }
  };

  return { payWithStripe };
}
