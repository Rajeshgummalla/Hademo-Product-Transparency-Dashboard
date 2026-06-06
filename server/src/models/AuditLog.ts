import { Schema, model, Document, Types } from 'mongoose';

export interface IAuditLog extends Document {
  user: Types.ObjectId; // Reference to User
  action: string;
  entity: string;
  entityId: Types.ObjectId;
  oldData?: Record<string, any>;
  newData?: Record<string, any>;
  timestamp: Date;
}

const AuditLogSchema = new Schema<IAuditLog>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  action: { type: String, required: true, index: true },
  entity: { type: String, required: true },
  entityId: { type: Schema.Types.ObjectId, required: true },
  oldData: { type: Schema.Types.Map, of: Schema.Types.Mixed },
  newData: { type: Schema.Types.Map, of: Schema.Types.Mixed },
  timestamp: { type: Date, default: Date.now, index: true }
});

export const AuditLog = model<IAuditLog>('AuditLog', AuditLogSchema);
