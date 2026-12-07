
import { motion } from "framer-motion";
import {
  FolderKanban,
  BookOpen,
  Quote,
  Users,
  TrendingUp,
} from "lucide-react";

interface ProfileStatsProps {
  projects: number;
  publications: number;
  citations: number;
  collaborators: number;
}

function ProfileStats({
  projects,
  publications,
  citations,
  collaborators,
}: ProfileStatsProps) {
  const stats = [
    {
      label: "Research Projects",
      value: projects,
      icon: FolderKanban,
      color: "text-violet-300",
      background: "bg-violet-500/10",
      trend: "Active research",
    },
    {
      label: "Publications",
      value: publications,
      icon: BookOpen,
      color: "text-cyan-300",
      background: "bg-cyan-500/10",
      trend: "Academic work",
    },
    {
      label: "Total Citations",
      value: citations,
      icon: Quote,
      color: "text-amber-300",
      background: "bg-amber-500/10",
      trend: "Research impact",
    },
    {
      label: "Collaborators",
      value: collaborators,
      icon: Users,
      color: "text-fuchsia-300",
      background: "bg-fuchsia-500/10",
      trend: "Research network",
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat, index) => {
        const Icon = stat.icon;

        return (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
            className="rounded-2xl border border-white/[0.07] bg-[#151621] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-violet-400/20"
          >
            <div className="flex items-center justify-between">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.background}`}
              >
                <Icon size={20} className={stat.color} />
              </div>

              <TrendingUp
                size={16}
                className="text-emerald-400/70"
              />
            </div>

            <p className="mt-5 text-2xl font-bold tracking-tight text-white">
              {stat.value.toLocaleString()}
            </p>

            <p className="mt-1 text-xs font-medium text-gray-400">
              {stat.label}
            </p>

            <p className="mt-3 text-[10px] text-gray-600">
              {stat.trend}
            </p>
          </motion.div>
        );
      })}
    </section>
  );
}

export default ProfileStats;
