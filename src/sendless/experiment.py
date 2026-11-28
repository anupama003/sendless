"""The experiment, defined once. The app, the Flagsmith setup and the verdict all read from here."""

from __future__ import annotations

from dataclasses import dataclass

EXPERIMENT_FLAG = "cart_nudge"  # multivariate: which nudge an abandoned cart gets
CHANNEL_FLAG = "nudge_channel"  # remote config + segment override: whatsapp | email
DISCOUNT_FLAG = "discount_percent"  # remote config: the offer in the discount arm
KILL_SWITCH = "nudges_enabled"  # off = no shopper gets any message
MESSAGE_COST_FLAG = "message_cost_whatsapp"  # remote config: rupees per delivered WhatsApp marketing message

HOLDOUT, REMINDER, DISCOUNT = "holdout", "reminder", "discount"
ARMS = (HOLDOUT, REMINDER, DISCOUNT)
CONTROL = REMINDER  # the flag's own value; holdout and discount are its variants
CHANNELS = ("whatsapp", "email")

EVENT_RETURNED = "returned_to_cart"
EVENT_ORDER = "order_placed"
EVENT_REVENUE = "revenue"
EVENT_OPTED_OUT = "opted_out"
EVENT_MESSAGE_COST = "message_cost"

# Meta's India rate for a delivered WhatsApp *marketing* message from 1 Jan 2026, before 18% GST,
# as reported by several Meta partners. Cart reminders are marketing messages. Email is treated as free.
DEFAULT_WHATSAPP_COST_INR = 0.8631

EXPERIMENT_NAME = "SendLess: does a discount recover more money than a reminder?"
HYPOTHESIS = (
    "Both nudges bring back more abandoned carts than sending nothing (holdout). "
    "A plain reminder earns at least as much revenue per abandoned cart as a discount, "
    "because much of the discount goes to shoppers who would have bought anyway."
)


@dataclass(frozen=True)
class MetricSpec:
    name: str
    event: str
    aggregation: str  # occurrence | sum
    direction: str  # up | down
    expected_direction: str  # increase | not_increase


METRICS = (
    MetricSpec("Abandoned shoppers who came back to their cart", EVENT_RETURNED, "occurrence", "up", "increase"),
    MetricSpec("Abandoned carts that became orders", EVENT_ORDER, "occurrence", "up", "increase"),
    MetricSpec("Revenue per abandoned cart (INR, after discount)", EVENT_REVENUE, "sum", "up", "increase"),
    MetricSpec("Shoppers who opted out of messages", EVENT_OPTED_OUT, "occurrence", "down", "not_increase"),
    MetricSpec("Messaging cost per abandoned cart (INR)", EVENT_MESSAGE_COST, "sum", "down", "not_increase"),
)
