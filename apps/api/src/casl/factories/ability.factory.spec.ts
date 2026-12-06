import { UserRole } from '../../user/user.constant';
import { Product } from '../../product/schemas/product.schema';
import { WarrantyClaim } from '../../product/schemas/warranty-claim.schema';

import { Action, CaslSubject } from '../casl.constant';
import { AbilityFactory } from './ability.factory';

describe('AbilityFactory', () => {
  const factory = new AbilityFactory();

  describe('createForUser', () => {
    it('should let staff manage products and read/update claims', () => {
      const ability = factory.createForUser({
        id: 'staff-id',
        role: UserRole.Staff,
      });

      for (const action of [
        Action.Create,
        Action.Read,
        Action.Update,
        Action.Delete,
      ]) {
        expect(ability.can(action, Product)).toBe(true);
      }
      expect(ability.can(Action.Read, WarrantyClaim)).toBe(true);
      expect(ability.can(Action.Update, WarrantyClaim)).toBe(true);
      expect(ability.can(Action.Create, WarrantyClaim)).toBe(false);
      expect(ability.can(Action.Delete, WarrantyClaim)).toBe(false);
      expect(ability.can(Action.Read, CaslSubject.Dashboard)).toBe(true);
    });

    it('should let customers read products and create/read claims', () => {
      const ability = factory.createForUser({
        id: 'customer-id',
        role: UserRole.Customer,
      });

      expect(ability.can(Action.Read, Product)).toBe(true);
      expect(ability.can(Action.Create, Product)).toBe(false);
      expect(ability.can(Action.Update, Product)).toBe(false);
      expect(ability.can(Action.Delete, Product)).toBe(false);
      expect(ability.can(Action.Create, WarrantyClaim)).toBe(true);
      expect(ability.can(Action.Read, WarrantyClaim)).toBe(true);
      expect(ability.can(Action.Update, WarrantyClaim)).toBe(false);
      expect(ability.can(Action.Delete, WarrantyClaim)).toBe(false);
      expect(ability.can(Action.Read, CaslSubject.Dashboard)).toBe(false);
    });

    it('should fall back to customer rules for an unknown role', () => {
      const ability = factory.createForUser({
        id: 'unknown-id',
        role: 'unknown' as UserRole,
      });

      expect(ability.can(Action.Read, Product)).toBe(true);
      expect(ability.can(Action.Create, Product)).toBe(false);
      expect(ability.can(Action.Create, WarrantyClaim)).toBe(true);
      expect(ability.can(Action.Update, WarrantyClaim)).toBe(false);
      expect(ability.can(Action.Read, CaslSubject.Dashboard)).toBe(false);
    });

    it('should detect the subject type from a class instance', () => {
      const ability = factory.createForUser({
        id: 'customer-id',
        role: UserRole.Customer,
      });

      expect(ability.can(Action.Read, new Product())).toBe(true);
      expect(ability.can(Action.Update, new WarrantyClaim())).toBe(false);
    });
  });
});
