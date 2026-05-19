# 🍽️ Intelligent Bistro

> A premium AI-powered restaurant ordering experience built with React Native (Expo) and Node.js.

Intelligent Bistro transforms food ordering into a conversational, personalized, and dynamic experience.

Instead of relying only on traditional taps and menus, users can naturally interact with an AI dining assistant to:

- Browse the menu
- Build combos
- Add or remove items from cart
- Request personalized recommendations
- Ask for ingredients
- Apply offers and coupons
- Add chef instructions
- Manage orders conversationally

The project was designed to simulate a modern food-tech product experience similar to:
- Zomato
- Uber Eats
- DoorDash
- Swiggy
- AI-native commerce applications

---

# 🎯 Project Objective

The challenge was to build:

- A visually polished React Native mobile application
- A Node.js backend capable of processing conversational ordering requests
- AI-driven cart management with structured actions
- A premium user experience focused on modern mobile commerce patterns

The application demonstrates how AI-assisted development can accelerate production-quality software creation while still maintaining strong architecture, UI quality, and interactive behavior.

---

# ✨ Key Highlights

## 🤖 Conversational AI Ordering

Users can naturally type:

- “Add 2 burgers and 3 Diet Cokes”
- “Remove all Diet Coke from my cart”
- “Build me a combo under $15”
- “I want something healthy”
- “I am lactose intolerant”
- “What are the ingredients in Peri Peri Fries?”
- “Empty the cart”

The AI assistant:

- Understands intent
- Parses quantities
- Matches only real menu items
- Returns structured cart actions
- Updates the cart automatically
- Suggests contextual items from the menu

---

## 🛒 Intelligent Cart Management

The cart system supports:

- Add item
- Remove exact quantity
- Remove all items
- Increment/decrement quantity
- Cart clearing
- Add-ons management
- Coupon discounts
- AI-driven cart updates

The cart can be controlled through:

1. Traditional UI interactions
2. Conversational AI commands

---

## 🎨 Premium Mobile UI

The interface was intentionally designed to feel modern and production-ready.

Features include:

- Dark luxury theme
- Premium orange accent palette
- Rounded modern card layouts
- Floating AI assistant button
- Animated interactions
- Dynamic lifestyle bundles
- Smooth checkout experience
- Full-screen celebration confetti
- Coupon system
- Clean spacing hierarchy
- Responsive scroll behavior

The design philosophy focused on:

- Minimal clutter
- Strong visual hierarchy
- Modern food-commerce aesthetics
- High readability
- Delightful micro-interactions

---

# 🧠 AI Architecture

The backend processes conversational requests and converts them into structured actions.

## Example

### User Input

```txt
Add 2 Diet Cokes and 1 Peri Peri Fries
```

### Backend Response

```json
{
  "reply": "Added 2 Diet Cokes and 1 Peri Peri Fries to your cart.",
  "actions": [
    {
      "type": "add_items",
      "items": [
        {
          "name": "Diet Coke",
          "quantity": 2
        },
        {
          "name": "Peri Peri Fries",
          "quantity": 1
        }
      ]
    }
  ]
}
```

The frontend then executes the returned cart actions.

---

# 🧩 Major Features

# 🍔 Menu System

- Categorized menu browsing
- Search functionality
- Veg / Non-Veg indicators
- Rich item cards
- Ingredient-aware AI
- Only real menu items are used by AI

---

# 🎁 Offers & Coupons System

Dedicated Offers tab with unlockable coupons.

Examples:

| Coupon | Logic |
|---|---|
| SAVE2 | 2% off above $25 |
| SAVE5 | 5% off above $50 |
| SAVE10 | 10% off above $100 |
| BIG20 | $20 off above $200 |
| NIGHT10 | 10% off after 10 PM |
| STUDY15 | 15% off Study Fuel bundle |
| FIT5 | 5% off healthy items |

Coupon discounts automatically update cart totals.

---

# 🧃 Smart Add-ons

Compact add-on system inside cart:

- Water Bottle
- Plates
- Spoons
- Tissues

Inspired by modern food delivery apps.

---

# 🧠 Lifestyle Bundles

AI-inspired lifestyle ordering presets:

- 🎓 Study Fuel
- 💪 Gym Recovery
- 🎬 Movie Night
- 🌙 Late Night Bite
- 🧘 Light Reset
- 🔥 Spicy Craving

Bundles:

- open inside premium modal cards
- contain curated items
- can be added in one tap
- influence recommendation style

---

# 🎉 Checkout Experience

Order completion includes:

- animated full-screen confetti
- app-themed celebration colors
- premium success modal
- polished order confirmation flow

---

# 🧠 Recommendation Engine

The AI assistant dynamically recommends menu items based on user context.

Examples:

| User Prompt | AI Behavior |
|---|---|
| “I need something healthy” | Suggests healthy menu items |
| “I want comforting food” | Suggests burgers/pizza/pasta |
| “I am lactose intolerant” | Suggests dairy-light menu options |
| “I want high calorie food” | Suggests calorie-dense menu items |
| “I want something sweet” | Suggests desserts |

All suggestions are strictly limited to real menu items.

---

# 🏗️ Tech Stack

## Frontend

- React Native
- Expo
- TypeScript
- Zustand (state management)
- Expo Router
- React Native Animated API
- Ionicons

## Backend

- Node.js
- Express.js
- TypeScript
- Conversational action parsing engine
- Structured JSON action responses

## AI Integration

- OpenAI API
- Intent parsing
- Structured cart action generation
- Conversational menu assistant

---

# 📂 Project Structure

```txt
apps/
 ├── api/
 │    ├── src/
 │    │    └── server.ts
 │
 ├── mobile/
 │    ├── app/
 │    │    ├── (tabs)/
 │    │    ├── index.tsx
 │    │    ├── explore.tsx
 │    │    ├── offers.tsx
 │    │
 │    ├── components/
 │    │    └── ChatPanel.tsx
 │    │
 │    ├── data/
 │    │    ├── menu.ts
 │    │    ├── bundles.ts
 │    │    └── coupons.ts
 │    │
 │    ├── store/
 │    │    └── cart.ts
```

---

# ⚡ Setup Instructions

# 1. Clone Repository

```bash
git clone <repo-url>
```

---

# 2. Install Dependencies

## Backend

```bash
cd apps/api
npm install
```

## Mobile

```bash
cd apps/mobile
npm install
```

---

# 3. Configure Environment Variables

Create:

```txt
apps/api/.env
```

Example:

```env
OPENAI_API_KEY=your_openai_key
PORT=3001
```

---

# 4. Run Backend

```bash
cd apps/api
npm run dev
```

---

# 5. Run Mobile App

```bash
cd apps/mobile
npx expo start -c
```

Scan the QR using Expo Go.

---

# 🔥 AI Development Workflow

This project intentionally explored AI-assisted software development.

AI tools were used to:

- accelerate implementation
- prototype UI systems
- refine architecture
- debug edge cases
- improve conversational logic
- iterate quickly on UX ideas

The development process focused heavily on:

- human-guided refinement
- system design decisions
- production-style UX polish
- intentional interaction design

Rather than blindly generating code, the process emphasized:

- architecture correctness
- user experience quality
- maintainability
- conversational reliability
- realistic commerce behavior

---

# 🧪 Edge Cases Handled

- removing exact quantities
- removing all items
- invalid menu requests
- nonsense AI prompts
- combo parsing
- menu-only suggestions
- cart persistence behavior
- coupon eligibility validation
- add-on quantity updates
- recommendation-only responses
- ingredient lookups
- AI fallback handling
- empty cart handling

---

# 📹 Loom Walkthrough

The Loom video demonstrates:

- Complete UI walkthrough
- Conversational ordering
- Cart synchronization
- Coupons & offers
- Lifestyle bundles
- AI ingredient lookups
- Recommendation engine
- Add-ons system
- Checkout experience
- Code structure overview

---

# 🚀 Final Notes

Intelligent Bistro was built to demonstrate:

- rapid AI-assisted product development
- production-style mobile UX
- conversational commerce patterns
- structured AI action systems
- polished frontend engineering
- real-world app architecture

The project intentionally goes beyond the original assignment requirements by adding:

- intelligent recommendation flows
- dynamic offers engine
- lifestyle bundles
- premium micro-interactions
- celebratory checkout UX
- contextual AI assistance
- advanced conversational cart management

The result is a modern AI-native restaurant ordering experience rather than a simple CRUD demo.

---

# 👨‍💻 Author

Ancy Patel