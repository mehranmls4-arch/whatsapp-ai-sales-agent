import {
  pgTable,
  serial,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  jsonb,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ---------- Enums ----------
export const leadStageEnum = pgEnum("lead_stage", [
  "new",
  "contacted",
  "qualified",
  "proposal",
  "appointment",
  "won",
  "lost",
]);

export const messageDirectionEnum = pgEnum("message_direction", [
  "inbound",
  "outbound",
]);

export const messageSenderEnum = pgEnum("message_sender", [
  "customer",
  "ai_agent",
  "human_agent",
  "system",
]);

export const conversationStatusEnum = pgEnum("conversation_status", [
  "active",
  "handoff",
  "closed",
]);

export const appointmentStatusEnum = pgEnum("appointment_status", [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
]);

export const handoffStatusEnum = pgEnum("handoff_status", ["open", "resolved"]);

export const followUpStatusEnum = pgEnum("follow_up_status", [
  "pending",
  "sent",
  "cancelled",
]);

export const stockStatusEnum = pgEnum("stock_status", [
  "in_stock",
  "low_stock",
  "out_of_stock",
]);

// ---------- Tables ----------

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 64 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 32 }).notNull().default("admin"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const customers = pgTable(
  "customers",
  {
    id: serial("id").primaryKey(),
    whatsappNumber: varchar("whatsapp_number", { length: 32 }).notNull().unique(),
    name: varchar("name", { length: 128 }),
    location: varchar("location", { length: 128 }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    whatsappIdx: index("customers_whatsapp_idx").on(t.whatsappNumber),
  })
);

export const conversations = pgTable(
  "conversations",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    status: conversationStatusEnum("status").notNull().default("active"),
    channel: varchar("channel", { length: 32 }).notNull().default("whatsapp"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    customerIdx: index("conversations_customer_idx").on(t.customerId),
  })
);

export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    direction: messageDirectionEnum("direction").notNull(),
    sender: messageSenderEnum("sender").notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    conversationIdx: index("messages_conversation_idx").on(t.conversationId),
  })
);

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    sku: varchar("sku", { length: 32 }).notNull().unique(),
    name: varchar("name", { length: 160 }).notNull(),
    category: varchar("category", { length: 64 }).notNull(),
    price: integer("price").notNull(), // PKR, integer to avoid float issues
    attributes: jsonb("attributes").$type<Record<string, string | number | boolean>>().notNull().default({}),
    description: text("description").notNull(),
    imageUrl: varchar("image_url", { length: 256 }),
    stockStatus: stockStatusEnum("stock_status").notNull().default("in_stock"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    categoryIdx: index("products_category_idx").on(t.category),
  })
);

export const leads = pgTable(
  "leads",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    conversationId: integer("conversation_id").references(() => conversations.id, {
      onDelete: "set null",
    }),
    intent: varchar("intent", { length: 32 }),
    productCategory: varchar("product_category", { length: 64 }),
    quantity: integer("quantity"),
    budgetMax: integer("budget_max"),
    preferredSize: varchar("preferred_size", { length: 64 }),
    location: varchar("location", { length: 128 }),
    purchaseTimeline: varchar("purchase_timeline", { length: 32 }),
    appointmentInterest: boolean("appointment_interest").notNull().default(false),
    stage: leadStageEnum("stage").notNull().default("new"),
    score: integer("score").notNull().default(0),
    scoreFactors: jsonb("score_factors").$type<Record<string, number>>().notNull().default({}),
    aiSummary: text("ai_summary"),
    lastCustomerMessageAt: timestamp("last_customer_message_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    customerIdx: index("leads_customer_idx").on(t.customerId),
    stageIdx: index("leads_stage_idx").on(t.stage),
  })
);

export const leadActivities = pgTable(
  "lead_activities",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 48 }).notNull(),
    description: text("description").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    leadIdx: index("lead_activities_lead_idx").on(t.leadId),
  })
);

export const appointments = pgTable(
  "appointments",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    preferredTimeText: varchar("preferred_time_text", { length: 128 }),
    scheduledFor: timestamp("scheduled_for"),
    notes: text("notes"),
    status: appointmentStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    leadIdx: index("appointments_lead_idx").on(t.leadId),
  })
);

export const automationRules = pgTable("automation_rules", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  trigger: varchar("trigger", { length: 64 }).notNull(),
  action: varchar("action", { length: 64 }).notNull(),
  config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const followUps = pgTable(
  "follow_ups",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    scheduledFor: timestamp("scheduled_for").notNull(),
    status: followUpStatusEnum("status").notNull().default("pending"),
    message: text("message").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    sentAt: timestamp("sent_at"),
  },
  (t) => ({
    leadIdx: index("follow_ups_lead_idx").on(t.leadId),
    statusIdx: index("follow_ups_status_idx").on(t.status),
  })
);

export const handoffs = pgTable(
  "handoffs",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id").references(() => leads.id, { onDelete: "set null" }),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    status: handoffStatusEnum("status").notNull().default("open"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at"),
  },
  (t) => ({
    conversationIdx: index("handoffs_conversation_idx").on(t.conversationId),
  })
);

export const agentRuns = pgTable(
  "agent_runs",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    messageId: integer("message_id").references(() => messages.id, { onDelete: "set null" }),
    userMessage: text("user_message").notNull(),
    decision: jsonb("decision").$type<Record<string, unknown>>().notNull().default({}),
    finalResponse: text("final_response").notNull(),
    provider: varchar("provider", { length: 32 }).notNull(),
    model: varchar("model", { length: 64 }),
    latencyMs: integer("latency_ms"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    conversationIdx: index("agent_runs_conversation_idx").on(t.conversationId),
  })
);

export const toolCalls = pgTable(
  "tool_calls",
  {
    id: serial("id").primaryKey(),
    agentRunId: integer("agent_run_id")
      .notNull()
      .references(() => agentRuns.id, { onDelete: "cascade" }),
    toolName: varchar("tool_name", { length: 64 }).notNull(),
    input: jsonb("input").$type<Record<string, unknown>>().notNull().default({}),
    output: jsonb("output").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    agentRunIdx: index("tool_calls_agent_run_idx").on(t.agentRunId),
  })
);

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  type: varchar("type", { length: 48 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  body: text("body").notNull(),
  relatedLeadId: integer("related_lead_id").references(() => leads.id, { onDelete: "set null" }),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Relations ----------
export const customersRelations = relations(customers, ({ many }) => ({
  conversations: many(conversations),
  leads: many(leads),
  appointments: many(appointments),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  customer: one(customers, { fields: [conversations.customerId], references: [customers.id] }),
  messages: many(messages),
  leads: many(leads),
  handoffs: many(handoffs),
  agentRuns: many(agentRuns),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  customer: one(customers, { fields: [leads.customerId], references: [customers.id] }),
  conversation: one(conversations, {
    fields: [leads.conversationId],
    references: [conversations.id],
  }),
  activities: many(leadActivities),
  appointments: many(appointments),
  followUps: many(followUps),
}));

export const leadActivitiesRelations = relations(leadActivities, ({ one }) => ({
  lead: one(leads, { fields: [leadActivities.leadId], references: [leads.id] }),
}));

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  lead: one(leads, { fields: [appointments.leadId], references: [leads.id] }),
  customer: one(customers, { fields: [appointments.customerId], references: [customers.id] }),
}));

export const followUpsRelations = relations(followUps, ({ one }) => ({
  lead: one(leads, { fields: [followUps.leadId], references: [leads.id] }),
}));

export const handoffsRelations = relations(handoffs, ({ one }) => ({
  lead: one(leads, { fields: [handoffs.leadId], references: [leads.id] }),
  conversation: one(conversations, {
    fields: [handoffs.conversationId],
    references: [conversations.id],
  }),
}));

export const agentRunsRelations = relations(agentRuns, ({ one, many }) => ({
  conversation: one(conversations, {
    fields: [agentRuns.conversationId],
    references: [conversations.id],
  }),
  toolCalls: many(toolCalls),
}));

export const toolCallsRelations = relations(toolCalls, ({ one }) => ({
  agentRun: one(agentRuns, { fields: [toolCalls.agentRunId], references: [agentRuns.id] }),
}));
