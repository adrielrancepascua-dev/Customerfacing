/** Terms & conditions, word for word from the client (Dec 22). */
export interface TermsSection {
  title: string;
  points: string[];
}

export const TERMS_INTRO = 'By placing an order with Papers & Petals, customers agree to the following terms:';

export const TERMS_SECTIONS: TermsSection[] = [
  {
    title: 'Order Confirmation & Payment',
    points: [
      'All downpayments must be settled on or before February 9. Orders with unpaid downpayments after the cutoff will be automatically forfeited.',
      'No changes, modifications, or additions to confirmed orders will be accepted after February 9.',
      'Cancellations will not be accepted after February 9.',
    ],
  },
  {
    title: 'Flower Availability & Substitutions',
    points: [
      'In the event that a particular flower or filler becomes unavailable, Papers & Petals reserves the right to replace it with an alternative of equal value and quality.',
      "During Valentine's season, we work with additional freelance florists to accommodate the high volume of orders. Slight variations in flower placement, wrapping styles, and styling may occur. Rest assured that our arrangement guidelines, color palette, and specified number of stems will be followed.",
    ],
  },
  {
    title: 'Delivery Schedule (February 12–14)',
    points: [
      'Deliveries will be made between 7:00 AM and 4:00 PM only. No fixed delivery times or specific time slots will be accommodated during these dates.',
      'If you require your order by a particular time, we recommend selecting store pickup and arranging a third-party delivery service (such as EZman or Lalamove) to collect your order at your preferred time.',
    ],
  },
  {
    title: 'Delivery Details',
    points: [
      'Customers must provide complete and accurate delivery information.',
      'Additional delivery attempts or address changes may incur extra charges.',
      'Delays caused by traffic, weather, or circumstances beyond our control may occur.',
    ],
  },
  {
    title: 'Customer Acknowledgment',
    points: ['By placing an order, customers confirm that they have read and agreed to these Terms & Conditions.'],
  },
];
