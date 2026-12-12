const config = require("./config")
const { Server } = require("socket.io")

let io = null

function initSocket(server) {
  io = new Server(server, {
    cors: { origin: config.cors.origin, credentials: true }
  })

  io.on("connection", (socket) => {
    socket.on("join", (userId) => {
      if (userId) {
        socket.join(`user:${userId}`)
        console.log(`Socket: user ${userId} connected`)
      }
    })

    socket.on("disconnect", () => {})
  })

  console.log("Socket.IO initialized")
}

function getIO() { return io }

function notifyUser(userId, event, data) {
  if (io) io.to(`user:${userId}`).emit(event, data)
}

module.exports = { initSocket, getIO, notifyUser }
