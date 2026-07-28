import express from 'express'
import cors from 'cors'
import "dotenv/config"
import uploadRoute from "./routes/upload.route.js"
import chatRoute from "./routes/chat.route.js"

const app = express()



const PORT = process.env.PORT || 5000


// middlewares
app.use(cors())
app.use(express.json()) 

// routes
app.get("/", (req, res) => {
  res.send("RAG App Backend is running!")
})


app.use("/api/upload", uploadRoute)
app.use("/api/chat", chatRoute);
app.use("/uploads", express.static("uploads"));


app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})