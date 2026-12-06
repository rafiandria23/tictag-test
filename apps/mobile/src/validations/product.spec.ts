import { CreateWarrantyClaimValidationSchema } from './product';

const messages = (result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) =>
  Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [
      issue.path.join('.'),
      issue.message,
    ]),
  );

describe('CreateWarrantyClaimValidationSchema', () => {
  const productId = '64b000000000000000000001';

  it('should trim and accept a valid claim', () => {
    expect(
      CreateWarrantyClaimValidationSchema.parse({
        name: ' Broken screen ',
        description: ' Cracked ',
        product: ` ${productId} `,
      }),
    ).toEqual({
      name: 'Broken screen',
      description: 'Cracked',
      product: productId,
    });
  });

  it('should report missing fields as empty', () => {
    expect(messages(CreateWarrantyClaimValidationSchema.safeParse({}))).toEqual(
      {
        name: 'Name must not be empty!',
        description: 'Description must not be empty!',
        product: 'Product must not be empty!',
      },
    );
  });

  it('should report wrongly typed fields as invalid', () => {
    expect(
      messages(
        CreateWarrantyClaimValidationSchema.safeParse({
          name: 1,
          description: 2,
          product: 3,
        }),
      ),
    ).toEqual({
      name: 'Name is invalid!',
      description: 'Description is invalid!',
      product: 'Product is invalid!',
    });
  });

  it('should reject blank text and a product id that is not a Mongo id', () => {
    expect(
      messages(
        CreateWarrantyClaimValidationSchema.safeParse({
          name: ' ',
          description: 'x',
          product: 'not-an-id',
        }),
      ),
    ).toEqual({
      name: 'Name must not be empty!',
      description: 'Description is invalid!',
      product: 'Product is invalid!',
    });
  });
});
