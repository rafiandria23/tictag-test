import { InferSubjects, Ability } from '@casl/ability';

import { Product } from '../product/schemas/product.schema';
import { WarrantyClaim } from '../product/schemas/warranty-claim.schema';

import { Action, CaslSubject } from './casl.constant';

export type Subject =
  InferSubjects<typeof Product | typeof WarrantyClaim> | CaslSubject | 'all';

export type AppAbility = Ability<[Action, Subject]>;

interface PolicyHandlerFunction {
  handle(ability: AppAbility): boolean;
}

type PolicyHandlerCallback = (ability: AppAbility) => boolean;

export type PolicyHandler = PolicyHandlerFunction | PolicyHandlerCallback;
