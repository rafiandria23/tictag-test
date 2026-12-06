import type { FC } from 'react';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useRouter, useLocalSearchParams, Redirect } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { skipToken } from '@reduxjs/toolkit/query/react';
import { TextInput, HelperText, Button } from 'react-native-paper';

import type {
  Product,
  CreateWarrantyClaimPayload,
} from '../../../interfaces/product';
import { CreateWarrantyClaimValidationSchema } from '../../../validations/product';
import { productApi, warrantyClaimApi } from '../../../services/product';
import { getErrorMessage } from '../../../utils/error';

import ProductCard from '../../../components/product/ProductCard';

const CreateWarrantyClaimScreen: FC = () => {
  const router = useRouter();
  const { product } = useLocalSearchParams<{ product?: Product['_id'] }>();
  const chosenProductStatus = productApi.useReadByIdQuery(
    product ?? skipToken,
    {
      refetchOnMountOrArgChange: true,
    },
  );
  const chosenProduct = chosenProductStatus.data?.data ?? null;
  const [create, createStatus] = warrantyClaimApi.useCreateMutation();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const form = useForm<CreateWarrantyClaimPayload>({
    mode: 'onSubmit',
    resolver: zodResolver(CreateWarrantyClaimValidationSchema),
    defaultValues: {
      name: '',
      description: '',
      product,
    },
  });

  const handleCreate = useCallback<
    (payload: CreateWarrantyClaimPayload) => Promise<void>
  >(
    async (payload) => {
      setSubmitError(null);

      try {
        await create(payload).unwrap();

        router.replace('/warranty-claims');
      } catch (error) {
        setSubmitError(getErrorMessage(error));
      }
    },
    [create, router],
  );

  if (!product) {
    return <Redirect href="/products" />;
  }

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{
        flex: 1,
      }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          padding: 32,
          gap: 32,
        }}
      >
        <HelperText type="error" visible={chosenProductStatus.isError}>
          Could not load the product.
        </HelperText>

        {chosenProduct && <ProductCard product={chosenProduct} />}

        <View
          style={{
            gap: 16,
          }}
        >
          <Controller
            control={form.control}
            name="name"
            disabled={createStatus.isLoading}
            render={({ field, fieldState }) => (
              <View>
                <TextInput
                  ref={field.ref}
                  disabled={field.disabled}
                  label="Name"
                  testID="name"
                  mode="outlined"
                  inputMode="text"
                  autoFocus
                  returnKeyType="next"
                  value={field.value}
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  error={!!fieldState.error}
                  onSubmitEditing={() => form.setFocus('description')}
                />

                <HelperText type="error">
                  {fieldState.error?.message}
                </HelperText>
              </View>
            )}
          />

          <Controller
            control={form.control}
            name="description"
            disabled={createStatus.isLoading}
            render={({ field, fieldState }) => (
              <View>
                <TextInput
                  ref={field.ref}
                  disabled={field.disabled}
                  label="Description"
                  testID="description"
                  mode="outlined"
                  inputMode="text"
                  multiline
                  value={field.value}
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  error={!!fieldState.error}
                />

                <HelperText type="error">
                  {fieldState.error?.message}
                </HelperText>
              </View>
            )}
          />
        </View>

        {submitError && <HelperText type="error">{submitError}</HelperText>}

        <Button
          mode="contained"
          disabled={createStatus.isLoading}
          loading={createStatus.isLoading}
          onPress={() => form.handleSubmit(handleCreate)()}
        >
          Submit
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CreateWarrantyClaimScreen;
