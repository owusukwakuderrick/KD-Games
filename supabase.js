
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://blfxtrsnfqfdeqwufvto.supabase.co";

const SUPABASE_KEY = "sb_publishable_q3m8LY5x7_clSBuSz23LZg_ztsFvVnJ";

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);