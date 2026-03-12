import { ObjectId } from 'mongodb';

export interface ApiKey {
  _id?: ObjectId;
  key: string;
  name: string;
  description?: string;
  project_id: string;
  team_id: string;
  created_by: string;
  created_at: Date;
  last_used?: Date;
  expires_at?: Date;
  is_active: boolean;
  permissions: {
    read: boolean;
    write: boolean;
    delete: boolean;
  };
  rate_limit?: {
    requests_per_hour: number;
    requests_per_day: number;
  };
  usage_stats: {
    total_requests: number;
    last_request?: Date;
  };
}