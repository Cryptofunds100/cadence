import { useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Download, HardDrive, Upload } from "lucide-react-native";
import { useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { useAuthStore } from "@/lib/auth";
import { exportBackup, importBackup } from "@/lib/storage";

type Status = { type: "ok" | "err"; text: string } | null;

export function DataPersistencePanel() {
  const uid = useAuthStore((s) => s.session?.user.id);
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);

  const flash = (s: Status) => {
    setStatus(s);
    setTimeout(() => setStatus(null), 3500);
  };

  const onExport = async () => {
    if (!uid) return;
    setBusy(true);
    try {
      const backup = await exportBackup(uid);
      const json = JSON.stringify(backup, null, 2);
      const filename = `habit-tracker-${new Date().toISOString().slice(0, 10)}.json`;
      if (Platform.OS === "web") {
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const file = new File(Paths.cache, filename);
        if (file.exists) file.delete();
        file.create();
        file.write(json);
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(file.uri, {
            mimeType: "application/json",
            dialogTitle: "Export habit tracker backup",
          });
        }
      }
      flash({ type: "ok", text: "Backup exported." });
    } catch {
      flash({ type: "err", text: "Export failed." });
    } finally {
      setBusy(false);
    }
  };

  const onImport = async () => {
    if (!uid) return;
    const res = await DocumentPicker.getDocumentAsync({
      type: "application/json",
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets[0]) return;
    setBusy(true);
    try {
      const file = new File(res.assets[0].uri);
      const text = await file.text();
      await importBackup(uid, JSON.parse(text));
      await qc.invalidateQueries();
      flash({ type: "ok", text: "Data restored." });
    } catch (err) {
      flash({
        type: "err",
        text: err instanceof Error ? err.message : "Import failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  const confirmImport = () => {
    Alert.alert(
      "Import backup",
      "This adds the backup's habits and history to your account.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Import", onPress: () => void onImport() },
      ],
    );
  };

  return (
    <Card className="p-4">
      <View className="flex-row items-center gap-3 mb-3">
        <View className="w-10 h-10 rounded-lg border border-cyan-400/30 bg-cyan-500/10 items-center justify-center">
          <HardDrive size={20} color="#67e8f9" />
        </View>
        <View className="flex-1">
          <Text className="text-slate-400 text-xs uppercase tracking-[3px]">
            Data persistence
          </Text>
          <Text className="text-slate-500 text-xs mt-0.5">
            Synced to your account. Export a backup anytime.
          </Text>
        </View>
      </View>

      <View className="flex-row gap-2">
        <Pressable
          onPress={onExport}
          disabled={busy}
          className="flex-1 flex-row items-center justify-center gap-2 px-3 py-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10"
          style={{ opacity: busy ? 0.5 : 1 }}
        >
          <Download size={14} color="#a5f3fc" />
          <Text className="text-cyan-200 text-xs">Export backup</Text>
        </Pressable>
        <Pressable
          onPress={confirmImport}
          disabled={busy}
          className="flex-1 flex-row items-center justify-center gap-2 px-3 py-2 rounded-xl border border-white/10 bg-white/5"
          style={{ opacity: busy ? 0.5 : 1 }}
        >
          <Upload size={14} color="#cbd5e1" />
          <Text className="text-slate-300 text-xs">Import</Text>
        </Pressable>
      </View>

      {status ? (
        <View
          className="mt-3 px-3 py-2 rounded-lg border"
          style={{
            backgroundColor:
              status.type === "ok" ? "rgba(16,185,129,0.1)" : "rgba(244,63,94,0.1)",
            borderColor:
              status.type === "ok" ? "rgba(52,211,153,0.3)" : "rgba(251,113,133,0.3)",
          }}
        >
          <Text
            className="text-xs"
            style={{ color: status.type === "ok" ? "#6ee7b7" : "#fda4af" }}
          >
            {status.text}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}
