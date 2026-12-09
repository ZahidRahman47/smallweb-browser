import { describeAddressError, normalizeAddress, parseAddress } from '@smallweb/shared';
import { Transform } from 'class-transformer';
import { ValidateBy, type ValidationOptions } from 'class-validator';

/**
 * DTO decorator for an address field: normalises the value (trim, lower-case…)
 * and then validates it with the shared address rules.
 */
export function IsSiteAddress(options?: ValidationOptions): PropertyDecorator {
  const normalise = Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeAddress(value) : value,
  );

  const validate = ValidateBy(
    {
      name: 'isSiteAddress',
      validator: {
        validate: (value: unknown) => typeof value === 'string' && parseAddress(value).ok,
        defaultMessage: (args) => {
          const value: unknown = args?.value;
          if (typeof value !== 'string') return 'address must be a string.';
          const result = parseAddress(value);
          return result.ok ? '' : describeAddressError(result.error);
        },
      },
    },
    options,
  );

  return (target, propertyKey) => {
    normalise(target, propertyKey);
    validate(target, propertyKey);
  };
}
