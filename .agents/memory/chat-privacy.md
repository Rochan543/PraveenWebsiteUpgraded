---
name: Chat privacy pattern
description: How chat messages are scoped per role in VR Camphor — chatType column drives filtering
---

Messages table has `chatType` ("admin_support" | "delivery_support") and `recipientId`.

- Admin `GET /chat/messages` → filters `chatType = "admin_support"`
- Delivery `GET /chat/messages` → filters `chatType = "delivery_support"` AND `recipientId = req.user.id`
- User `GET /chat/messages` → returns all messages where they are sender or recipient, client filters by target

ChatWidget sends `chatType: "admin_support"` when talking to admin, `chatType: "delivery_support"` + `recipientId: deliveryPartnerId` when talking to delivery partner.

**Why:** Without filtering, admin sees delivery chat and delivery sees admin chat — a privacy violation.

**How to apply:** Always pass chatType in the request body. Backend route must filter by chatType + recipientId for delivery scope.
