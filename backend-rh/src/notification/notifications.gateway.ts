
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';


interface NotificationPayload {
  type: 'PERSONAL' | 'ADMIN' | 'GLOBAL' | 'LEAVE_REQUEST' | 'SYSTEM';
  message: string;
  data?: any;
  date: Date;
}

@WebSocketGateway({
  cors: {
    origin: '*', 
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'], 
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger('NotificationsGateway');

  handleConnection(client: Socket) {
   
    this.logger.log(`🔌 Client connecté : ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.warn(`❌ Client déconnecté : ${client.id}`);
  }

 
  @SubscribeMessage('join_room')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() room: string,
  ) {
    client.join(room);
    this.logger.debug(`👥 ${client.id} a rejoint la salle : ${room}`);
    return { event: 'joined', room };
  }


  notifyUser(userId: number | string, message: string, data?: any) {
    const payload: NotificationPayload = {
      type: 'PERSONAL',
      message,
      data,
      date: new Date(),
    };
    this.server.to(`user_${userId}`).emit('notification', payload);
  }

  notifyAdmins(message: string, data?: any) {
    const payload: NotificationPayload = {
      type: 'ADMIN',
      message,
      data,
      date: new Date(),
    };
    this.server.to('admins').emit('notification', payload);
  }


  notifyAll(message: string, type: NotificationPayload['type'] = 'GLOBAL') {
    const payload: NotificationPayload = {
      type,
      message,
      date: new Date(),
    };
    this.server.emit('notification', payload);
  }
}