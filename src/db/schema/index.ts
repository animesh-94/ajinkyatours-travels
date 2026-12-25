import { relations } from "drizzle-orm";

export * from "./enums";
export * from "./auth";
export * from "./fleet";
export * from "./bookings";
export * from "./pricing";
export * from "./ops";

import { brokerKycDocuments, brokers, users } from "./auth";
import {
  adminSeatHolds,
  bookingSeats,
  bookings,
  brokerCommissionLedger,
  brokerWalletTopupRequests,
  brokerWalletTransactions,
  payments,
  refunds,
  seatHolds,
} from "./bookings";
import { routeStops, routes, tripSeats, trips, vehicles } from "./fleet";
import { pricingRules } from "./pricing";

export const usersRelations = relations(users, ({ one }) => ({
  broker: one(brokers, {
    fields: [users.id],
    references: [brokers.userId],
  }),
}));

export const brokersRelations = relations(brokers, ({ one, many }) => ({
  user: one(users, {
    fields: [brokers.userId],
    references: [users.id],
  }),
  kycDocuments: many(brokerKycDocuments),
  bookings: many(bookings),
  ledgerEntries: many(brokerCommissionLedger),
  walletTransactions: many(brokerWalletTransactions),
  walletTopupRequests: many(brokerWalletTopupRequests),
}));

export const brokerKycDocumentsRelations = relations(
  brokerKycDocuments,
  ({ one }) => ({
    broker: one(brokers, {
      fields: [brokerKycDocuments.brokerId],
      references: [brokers.id],
    }),
  }),
);

export const routesRelations = relations(routes, ({ many }) => ({
  stops: many(routeStops),
  trips: many(trips),
  pricingRules: many(pricingRules),
}));

export const routeStopsRelations = relations(routeStops, ({ one }) => ({
  route: one(routes, {
    fields: [routeStops.routeId],
    references: [routes.id],
  }),
}));

export const vehiclesRelations = relations(vehicles, ({ many }) => ({
  trips: many(trips),
}));

export const tripsRelations = relations(trips, ({ one, many }) => ({
  route: one(routes, {
    fields: [trips.routeId],
    references: [routes.id],
  }),
  vehicle: one(vehicles, {
    fields: [trips.vehicleId],
    references: [vehicles.id],
  }),
  seats: many(tripSeats),
  holds: many(seatHolds),
  bookings: many(bookings),
}));

export const tripSeatsRelations = relations(tripSeats, ({ one, many }) => ({
  trip: one(trips, {
    fields: [tripSeats.tripId],
    references: [trips.id],
  }),
  bookingSeats: many(bookingSeats),
}));

export const seatHoldsRelations = relations(seatHolds, ({ one }) => ({
  trip: one(trips, {
    fields: [seatHolds.tripId],
    references: [trips.id],
  }),
  boardingStop: one(routeStops, {
    fields: [seatHolds.boardingStopId],
    references: [routeStops.id],
  }),
  droppingStop: one(routeStops, {
    fields: [seatHolds.droppingStopId],
    references: [routeStops.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  trip: one(trips, {
    fields: [bookings.tripId],
    references: [trips.id],
  }),
  hold: one(seatHolds, {
    fields: [bookings.holdId],
    references: [seatHolds.id],
  }),
  boardingStop: one(routeStops, {
    fields: [bookings.boardingStopId],
    references: [routeStops.id],
  }),
  droppingStop: one(routeStops, {
    fields: [bookings.droppingStopId],
    references: [routeStops.id],
  }),
  broker: one(brokers, {
    fields: [bookings.brokerId],
    references: [brokers.id],
  }),
  seats: many(bookingSeats),
  payments: many(payments),
  refund: one(refunds),
  ledgerEntries: many(brokerCommissionLedger),
}));

export const bookingSeatsRelations = relations(bookingSeats, ({ one }) => ({
  booking: one(bookings, {
    fields: [bookingSeats.bookingId],
    references: [bookings.id],
  }),
  trip: one(trips, {
    fields: [bookingSeats.tripId],
    references: [trips.id],
  }),
  tripSeat: one(tripSeats, {
    fields: [bookingSeats.tripSeatId],
    references: [tripSeats.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  booking: one(bookings, {
    fields: [payments.bookingId],
    references: [bookings.id],
  }),
}));

export const refundsRelations = relations(refunds, ({ one }) => ({
  booking: one(bookings, {
    fields: [refunds.bookingId],
    references: [bookings.id],
  }),
  payment: one(payments, {
    fields: [refunds.paymentId],
    references: [payments.id],
  }),
}));

export const brokerCommissionLedgerRelations = relations(
  brokerCommissionLedger,
  ({ one }) => ({
    broker: one(brokers, {
      fields: [brokerCommissionLedger.brokerId],
      references: [brokers.id],
    }),
    booking: one(bookings, {
      fields: [brokerCommissionLedger.bookingId],
      references: [bookings.id],
    }),
  }),
);

export const brokerWalletTransactionsRelations = relations(
  brokerWalletTransactions,
  ({ one }) => ({
    broker: one(brokers, {
      fields: [brokerWalletTransactions.brokerId],
      references: [brokers.id],
    }),
    booking: one(bookings, {
      fields: [brokerWalletTransactions.bookingId],
      references: [bookings.id],
    }),
    refund: one(refunds, {
      fields: [brokerWalletTransactions.refundId],
      references: [refunds.id],
    }),
  }),
);

export const brokerWalletTopupRequestsRelations = relations(
  brokerWalletTopupRequests,
  ({ one }) => ({
    broker: one(brokers, {
      fields: [brokerWalletTopupRequests.brokerId],
      references: [brokers.id],
    }),
  }),
);

export const pricingRulesRelations = relations(pricingRules, ({ one }) => ({
  route: one(routes, {
    fields: [pricingRules.appliesToRouteId],
    references: [routes.id],
  }),
}));

export const adminSeatHoldsRelations = relations(adminSeatHolds, ({ one }) => ({
  trip: one(trips, {
    fields: [adminSeatHolds.tripId],
    references: [trips.id],
  }),
  booking: one(bookings, {
    fields: [adminSeatHolds.bookingId],
    references: [bookings.id],
  }),
  createdBy: one(users, {
    fields: [adminSeatHolds.createdByUserId],
    references: [users.id],
  }),
}));

