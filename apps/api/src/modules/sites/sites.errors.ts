/**
 * Domain errors raised by the sites repository. They say what went wrong in
 * the data, not how to answer over HTTP: the service decides that.
 */

/** Someone else created a site at the same address at the same moment. */
export class AddressTakenError extends Error {
  constructor(readonly address: string) {
    super(`A site was just published at ${address}.`);
    this.name = 'AddressTakenError';
  }
}

/** Another revision of the same site was published at the same moment. */
export class StaleRevisionError extends Error {
  constructor(readonly address: string) {
    super(`${address} was updated while publishing.`);
    this.name = 'StaleRevisionError';
  }
}
