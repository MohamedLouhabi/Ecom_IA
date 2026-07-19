# 🛍️ Ecom IA – AI-Powered E-Commerce Platform

A modern full-stack e-commerce platform built with **Next.js 15**, **TypeScript**, and **PostgreSQL**, featuring an intelligent **AI Shopping Assistant** that helps customers discover products, compare options, and receive personalized recommendations through natural conversations.

The platform combines a clean shopping experience with AI-powered assistance, making online shopping faster, smarter, and more engaging.

---

## 📸 Preview

> Add screenshots or a demo GIF here.

![Homepage](public/preview-home.png)

---

## ✨ Features

### 🤖 AI Shopping Assistant
- Intelligent product recommendations
- Natural language conversations
- Product comparisons
- Personalized shopping suggestions
- Instant answers to customer questions

### 🛍️ E-Commerce
- Browse products by category
- Product search
- Advanced filtering
- Product detail pages
- Shopping cart
- Responsive checkout flow
- Product image gallery

### 👤 User Features
- User authentication
- Secure login & registration
- User profiles
- Order history
- Wishlist support

### ⚡ Performance
- Next.js App Router
- Server Components
- Optimized image loading
- Fast page navigation
- SEO optimized

### 🎨 UI/UX
- Modern responsive design
- Mobile-first interface
- Smooth animations
- Clean and intuitive user experience

---

# 🛠️ Tech Stack

| Technology | Description |
|------------|-------------|
| Next.js 15 | React Framework |
| React 19 | Frontend |
| TypeScript | Type Safety |
| Tailwind CSS | Styling |
| PostgreSQL | Database |
| Prisma | ORM |
| OpenAI API | AI Chat Assistant |
| NextAuth / Auth.js | Authentication |
| Vercel | Deployment |

---

# 📂 Project Structure

```
Ecom_IA/
│
├── app/
├── components/
├── lib/
├── prisma/
├── public/
├── hooks/
├── styles/
├── types/
├── middleware.ts
├── package.json
└── README.md
```

---

# 🚀 Getting Started

## Prerequisites

Make sure you have installed:

- Node.js 18+
- npm / pnpm / yarn / bun
- PostgreSQL

---

## Clone the Repository

```bash
git clone https://github.com/MohamedLouhabi/Ecom_IA.git
```

Navigate into the project:

```bash
cd Ecom_IA
```

---

## Install Dependencies

Using npm

```bash
npm install
```

Or using pnpm

```bash
pnpm install
```

Or using yarn

```bash
yarn install
```

---

# ⚙️ Environment Variables

Create a `.env.local` file in the project root.

Example:

```env
DATABASE_URL=

OPENAI_API_KEY=

NEXTAUTH_SECRET=

NEXTAUTH_URL=http://localhost:3000

AUTH_TRUST_HOST=true
```

Fill in the required credentials before running the application.

---

# 🗄️ Database

Run Prisma migrations:

```bash
npx prisma migrate dev
```

Generate Prisma Client:

```bash
npx prisma generate
```

(Optional)

Open Prisma Studio:

```bash
npx prisma studio
```

---

# ▶️ Running the Project

Start the development server:

```bash
npm run dev
```

or

```bash
pnpm dev
```

Visit:

```
http://localhost:3000
```

The application will automatically reload whenever you make changes.

---

# 🤖 AI Shopping Assistant

The integrated AI assistant helps users by:

- Finding products based on natural language
- Comparing products
- Recommending similar products
- Suggesting products based on customer needs
- Answering shopping questions instantly

Example:

> "I'm looking for wireless headphones under $100 with good battery life."

The AI will recommend the best matching products from the catalog.

---

# 📦 Build for Production

Create the production build:

```bash
npm run build
```

Run the production server:

```bash
npm start
```

---

# 🚀 Deployment

The easiest deployment method is **Vercel**.

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Add the required environment variables.
4. Deploy.

---

# 📈 Future Improvements

- Stripe payments
- PayPal integration
- Product reviews
- Inventory management
- Admin dashboard
- Analytics dashboard
- Coupons & discounts
- Email notifications
- Multi-language support
- Dark mode

---

# 🤝 Contributing

Contributions are welcome!

1. Fork the repository.
2. Create your feature branch.

```bash
git checkout -b feature/amazing-feature
```

3. Commit your changes.

```bash
git commit -m "Add amazing feature"
```

4. Push the branch.

```bash
git push origin feature/amazing-feature
```

5. Open a Pull Request.

---

# 📄 License

This project is licensed under the **MIT License**.

---

# 👨‍💻 Author

### Mohamed Louhabi

🌐 Portfolio  
https://mohamedlouhabi.github.io/portfolio/

💻 GitHub  
https://github.com/MohamedLouhabi

Repository:

https://github.com/MohamedLouhabi/Ecom_IA

---

⭐ If you like this project, consider giving it a star on GitHub!