import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { format, addDays, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, isToday, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { 
  LayoutDashboard, 
  Calendar as CalendarIcon, 
  ListTodo, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Circle, 
  Clock, 
  MoreVertical, 
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  BarChart3,
  CheckSquare
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  ResponsiveContainer, 
  Tooltip as RechartsTooltip, 
  XAxis, 
  YAxis 
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';

// --- Types ---
type Priority = 'High' | 'Medium' | 'Low';
type Status = 'Pending' | 'In Progress' | 'Completed';

interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  priority: Priority;
  status: Status;
  createdAt: string;
}

// --- Components ---

// 1. Neo Card (Data Tile)
const NeoCard = ({ children, className = "", hoverEffect = false }: { children: React.ReactNode, className?: string, hoverEffect?: boolean }) => (
  <div className={`neo-glass rounded-xl p-6 relative overflow-hidden group ${hoverEffect ? 'hover:bg-white/[0.05] transition-colors duration-300' : ''} ${className}`}>
    {children}
    {hoverEffect && <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-500/5 to-cyan-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />}
  </div>
);


// 2. Priority Badge
const PriorityBadge = ({ priority }: { priority: Priority }) => {
  const colors = {
    High: 'text-red-400 bg-red-400/10 border-red-400/20',
    Medium: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
    Low: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  };
  
  const labels = {
    High: 'Alta',
    Medium: 'Media',
    Low: 'Baja',
  };

  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium border ${colors[priority]}`}>
      {labels[priority]}
    </span>
  );
};

// 3. Status Badge
const StatusBadge = ({ status }: { status: Status }) => {
  const colors = {
    'Pending': 'text-gray-400 bg-gray-400/10 border-gray-400/20',
    'In Progress': 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
    'Completed': 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  };

  const labels = {
    'Pending': 'Pendiente',
    'In Progress': 'En Progreso',
    'Completed': 'Completada',
  };
  
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium border ${colors[status]} flex items-center gap-1`}>
      {status === 'Completed' && <CheckCircle2 className="w-3 h-3" />}
      {status === 'In Progress' && <Clock className="w-3 h-3" />}
      {status === 'Pending' && <Circle className="w-3 h-3" />}
      {labels[status]}
    </span>
  );
};

// --- Main Application ---

export default function TaskFlow() {
  const { toast } = useToast();
  
  // --- State ---
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [editTaskId, setEditTaskId] = useState<string | null>(null);
  
  const [view, setView] = useState<'dashboard' | 'calendar' | 'list'>('dashboard');
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  
  // Form State
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [priority, setPriority] = useState<Priority>('Medium');

  // Calendar State
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Filters
  const [filterStatus, setFilterStatus] = useState<Status | 'All'>('All');
  const [filterPriority, setFilterPriority] = useState<Priority | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // --- Effects ---
  // Cargar tareas desde Supabase
  useEffect(() => {
    const fetchTasks = async () => {
      setLoading(true);
      const { data, error } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
      if (!error && data) setTasks(data);
      setLoading(false);
    };
    fetchTasks();
  }, []);

  // --- Actions ---
  // Crear o editar tarea en Supabase
  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    if (editTaskId) {
      // Editar tarea existente
      const { error } = await supabase.from('tasks').update({
        title,
        description: desc,
        due_date: date,
        priority,
      }).eq('id', editTaskId);
      if (!error) {
        toast({ title: "Tarea Editada", description: "La tarea fue actualizada." });
        setEditTaskId(null);
        setNewTaskOpen(false);
        setTitle('');
        setDesc('');
        setPriority('Medium');
        // Recargar tareas
        const { data } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
        if (data) setTasks(data);
      }
      return;
    }
    // Crear nueva tarea
    const { error } = await supabase.from('tasks').insert({
      title,
      description: desc,
      due_date: date,
      priority,
      status: 'Pending',
    });
    if (!error) {
      toast({ title: "Tarea Creada", description: "Nueva tarea añadida al flujo." });
      setNewTaskOpen(false);
      setTitle('');
      setDesc('');
      setPriority('Medium');
      // Recargar tareas
      const { data } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
      if (data) setTasks(data);
    }
  };

  const toggleStatus = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const newStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    await supabase.from('tasks').update({ status: newStatus }).eq('id', id);
    const { data } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
    if (data) setTasks(data);
  };

  const deleteTask = async (id: string) => {
    await supabase.from('tasks').delete().eq('id', id);
    toast({
      title: "Tarea Eliminada",
      description: "Tarea eliminada del sistema.",
      variant: "destructive"
    });
    const { data } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
    if (data) setTasks(data);
  };

  // --- Computed Data ---
  const todayTasks = tasks.filter(t => t.due_date && isSameDay(parseISO(t.due_date), new Date()));
  const pendingTasks = tasks.filter(t => t.status !== 'Completed').length;
  const completedTasks = tasks.filter(t => t.status === 'Completed').length;
  const completionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const filteredTasks = tasks.filter(t => {
    const matchStatus = filterStatus === 'All' || t.status === filterStatus;
    const matchPriority = filterPriority === 'All' || t.priority === filterPriority;
    const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchStatus && matchPriority && matchSearch;
  });

  // Mock Data for Charts
  const activityData = [
    { name: 'Lun', tasks: 4 },
    { name: 'Mar', tasks: 7 },
    { name: 'Mié', tasks: 5 },
    { name: 'Jue', tasks: 9 },
    { name: 'Vie', tasks: 6 },
    { name: 'Sáb', tasks: 3 },
    { name: 'Dom', tasks: 4 },
  ];

  // --- Render Helpers ---
  
  const renderCalendar = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { locale: es });
    const endDate = endOfWeek(monthEnd, { locale: es });
    const days = eachDayOfInterval({ start: startDate, end: endDate });

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white/90 font-sans capitalize">{format(currentMonth, 'MMMM yyyy', { locale: es })}</h2>
          <div className="flex gap-2">
            <button onClick={() => setCurrentMonth(addDays(currentMonth, -30))} className="p-2 hover:bg-white/10 rounded-lg transition-colors"><ChevronLeft className="w-5 h-5" /></button>
            <button onClick={() => setCurrentMonth(addDays(currentMonth, 30))} className="p-2 hover:bg-white/10 rounded-lg transition-colors"><ChevronRight className="w-5 h-5" /></button>
          </div>
        </div>
        
        <div className="grid grid-cols-7 gap-2 text-center mb-2 text-xs font-medium text-white/40 uppercase tracking-wider">
          {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(d => <div key={d}>{d}</div>)}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {days.map((day, dayIdx) => {
            const dayTasks = tasks.filter(t => t.due_date && isSameDay(parseISO(t.due_date), day));
            const isSelected = isSameDay(day, selectedDate);
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isTodayDate = isToday(day);

            return (
              <motion.button
                key={day.toString()}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedDate(day)}
                className={`
                  h-24 rounded-xl border flex flex-col items-start justify-start p-3 transition-all relative overflow-hidden
                  ${!isCurrentMonth ? 'opacity-30 bg-transparent border-transparent' : ''}
                  ${isSelected 
                    ? 'bg-cyan-500/10 border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.15)]' 
                    : 'bg-white/[0.02] border-white/[0.05] hover:bg-white/[0.05] hover:border-white/[0.1]'}
                `}
              >
                <span className={`text-sm font-medium ${isTodayDate ? 'text-cyan-400' : 'text-white/80'}`}>
                  {format(day, 'd')}
                </span>
                
                <div className="mt-auto w-full flex flex-wrap gap-1">
                  {dayTasks.slice(0, 4).map((t, i) => (
                    <div 
                      key={i} 
                      className={`w-1.5 h-1.5 rounded-full ${
                        t.priority === 'High' ? 'bg-red-400' : 
                        t.priority === 'Medium' ? 'bg-orange-400' : 'bg-emerald-400'
                      }`} 
                    />
                  ))}
                  {dayTasks.length > 4 && <span className="text-[10px] text-white/40">+</span>}
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="mt-8">
          <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
            <ListTodo className="w-5 h-5 text-cyan-400" />
            Tareas para {format(selectedDate, 'd MMM', { locale: es })}
          </h3>
          <div className="space-y-3">
            {tasks.filter(t => t.due_date && isSameDay(parseISO(t.due_date), selectedDate)).length === 0 ? (
              <div className="text-white/30 text-sm italic py-4">No hay tareas programadas para este día.</div>
            ) : (
              tasks.filter(t => t.due_date && isSameDay(parseISO(t.due_date), selectedDate)).map(task => (
                <div key={task.id} className="flex items-center justify-between p-4 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                  <div className="flex items-center gap-3">
                    <button onClick={() => toggleStatus(task.id)} className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${task.status === 'Completed' ? 'bg-cyan-500 border-cyan-500 text-black' : 'border-white/30 hover:border-cyan-400'}`}>
                      {task.status === 'Completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>
                    <span className={task.status === 'Completed' ? 'line-through text-white/30' : 'text-white/90'}>{task.title}</span>
                  </div>
                  <PriorityBadge priority={task.priority} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  };

  // --- Main Render ---
  return (
    <div className="min-h-screen bg-[#0B0B0D] text-white selection:bg-cyan-500/30 pb-20">
      {loading && <div className="p-8 text-center text-white/40">Cargando tareas...</div>}
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#0B0B0D]/80 border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center">
            <h1 className="text-xl font-bold tracking-tight font-sans bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-white/60">
              Administrador de Tareas
            </h1>
          </div>
          
          <nav className="hidden md:flex items-center gap-1 bg-white/[0.03] p-1 rounded-lg border border-white/[0.05]">
            {[
              { id: 'dashboard', label: 'Panel', icon: LayoutDashboard },
              { id: 'list', label: 'Todas las Tareas', icon: ListTodo },
              { id: 'calendar', label: 'Calendario', icon: CalendarIcon },
            ].map(item => (
              <button
                key={item.id}
                onClick={() => setView(item.id as any)}
                className={`
                  px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-all
                  ${view === item.id 
                    ? 'bg-white/[0.08] text-white shadow-sm' 
                    : 'text-white/50 hover:text-white hover:bg-white/[0.04]'}
                `}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </nav>

          <button 
            onClick={() => setNewTaskOpen(true)}
            className="bg-cyan-500 hover:bg-cyan-400 text-black font-semibold px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)]"
          >
            <Plus className="w-4 h-4" />
            Nueva Tarea
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {view === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              {/* Top Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <NeoCard hoverEffect className="flex flex-col justify-between h-32">
                  <div className="text-white/50 text-sm font-medium uppercase tracking-wider">Total de Tareas</div>
                  <div className="text-4xl font-bold font-mono">{tasks.length}</div>
                  <div className="text-xs text-white/30 mt-2 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-emerald-400" /> +12% esta semana
                  </div>
                </NeoCard>
                <NeoCard hoverEffect className="flex flex-col justify-between h-32">
                  <div className="text-white/50 text-sm font-medium uppercase tracking-wider">Pendientes</div>
                  <div className="text-4xl font-bold font-mono text-red-500">{pendingTasks}</div>
                  <div className="w-full bg-white/10 h-1 mt-2 rounded-full overflow-hidden">
                    <div className="bg-red-500 h-full" style={{ width: `${tasks.length > 0 ? (pendingTasks/tasks.length)*100 : 0}%` }} />
                  </div>
                </NeoCard>
                <NeoCard hoverEffect className="flex flex-col justify-between h-32">
                  <div className="text-white/50 text-sm font-medium uppercase tracking-wider">Completadas</div>
                  <div className="text-4xl font-bold font-mono text-emerald-500">{completedTasks}</div>
                  <div className="w-full bg-white/10 h-1 mt-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full" style={{ width: `${completionRate}%` }} />
                  </div>
                </NeoCard>
                <NeoCard hoverEffect className="flex flex-col justify-between h-32">
                  <div className="text-white/50 text-sm font-medium uppercase tracking-wider">Productividad</div>
                  <div className="text-4xl font-bold font-mono text-cyan-400">{completionRate}%</div>
                  <div className="w-full bg-white/10 h-1 mt-2 rounded-full overflow-hidden">
                    <div className="bg-cyan-400 h-full" style={{ width: `${completionRate}%` }} />
                  </div>
                </NeoCard>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Today's Tasks */}
                <div className="lg:col-span-2 space-y-6">
                  <h2 className="text-xl font-bold text-white/90">Enfoque de Hoy</h2>
                  <div className="grid gap-4">
                    {todayTasks.length === 0 ? (
                      <NeoCard className="p-8 text-center border-dashed border-white/10">
                        <div className="text-white/40">No hay tareas para hoy. Disfruta tu libertad.</div>
                      </NeoCard>
                    ) : (
                      todayTasks.map(task => (
                        <NeoCard key={task.id} hoverEffect className="flex items-center justify-between p-4 group">
                          <div className="flex items-center gap-4">
                            <button 
                              onClick={() => toggleStatus(task.id)}
                              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                task.status === 'Completed' 
                                  ? 'bg-cyan-500 border-cyan-500 text-black' 
                                  : 'border-white/20 hover:border-cyan-400'
                              }`}
                            >
                              {task.status === 'Completed' && <CheckCircle2 className="w-4 h-4" />}
                            </button>
                            <div>
                              <h3 className={`font-medium ${task.status === 'Completed' ? 'line-through text-white/30' : 'text-white'}`}>
                                {task.title}
                              </h3>
                              <p className="text-xs text-white/40 mt-0.5">{task.description || "Sin descripción"}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <PriorityBadge priority={task.priority} />
                            <button onClick={() => { setEditTaskId(task.id); setNewTaskOpen(true); setTitle(task.title); setDesc(task.description); setDate(task.dueDate); setPriority(task.priority); }} className="text-white/20 hover:text-cyan-400 transition-colors" title="Editar">
                              <BarChart3 className="w-4 h-4" />
                            </button>
                            <button onClick={() => deleteTask(task.id)} className="text-white/20 hover:text-red-400 transition-colors" title="Eliminar">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </NeoCard>
                      ))
                    )}
                  </div>
                </div>

                {/* Mini Stats */}
                <div className="space-y-6">
                  <h2 className="text-xl font-bold text-white/90">Analíticas</h2>
                  <NeoCard className="h-64 flex flex-col">
                    <div className="text-sm font-medium text-white/50 mb-4">Actividad Semanal</div>
                    <div className="flex-1 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={activityData}>
                          <XAxis dataKey="name" stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} />
                          <YAxis stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} />
                          <RechartsTooltip 
                            contentStyle={{ backgroundColor: '#0B0B0D', border: '1px solid #ffffff10', borderRadius: '8px' }}
                            itemStyle={{ color: '#fff' }}
                          />
                          <Line type="monotone" dataKey="tasks" stroke="#22d3ee" strokeWidth={2} dot={{ fill: '#0B0B0D', stroke: '#22d3ee', r: 4 }} activeDot={{ r: 6, fill: '#22d3ee' }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </NeoCard>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'list' && (
            <motion.div 
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Controls */}
              <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white/[0.02] p-4 rounded-xl border border-white/[0.05]">
                <div className="relative w-full md:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <input 
                    type="text" 
                    placeholder="Buscar tareas..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-black/20 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                  <select 
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as any)}
                    className="bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500/50"
                  >
                    <option value="All">Todos los Estados</option>
                    <option value="Pending">Pendiente</option>
                    <option value="In Progress">En Progreso</option>
                    <option value="Completed">Completada</option>
                  </select>
                  <select 
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value as any)}
                    className="bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500/50"
                  >
                    <option value="All">Todas las Prioridades</option>
                    <option value="High">Alta</option>
                    <option value="Medium">Media</option>
                    <option value="Low">Baja</option>
                  </select>
                </div>
              </div>

              {/* Table Header */}
              <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 text-xs font-medium text-white/40 uppercase tracking-wider border-b border-white/[0.05]">
                <div className="col-span-5">Tarea</div>
                <div className="col-span-2">Fecha Vencimiento</div>
                <div className="col-span-2">Estado</div>
                <div className="col-span-2">Prioridad</div>
                <div className="col-span-1 text-right">Acciones</div>
              </div>

              {/* List */}
              <div className="space-y-2">
                {filteredTasks.map(task => (
                  <motion.div 
                    layout
                    key={task.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="group grid grid-cols-1 md:grid-cols-12 gap-4 p-4 md:px-6 md:py-4 items-center bg-white/[0.02] hover:bg-white/[0.04] border border-transparent hover:border-white/[0.05] rounded-xl transition-all"
                  >
                    <div className="col-span-5">
                      <div className="font-medium text-white/90">{task.title}</div>
                      {task.description && <div className="text-xs text-white/40 truncate">{task.description}</div>}
                    </div>
                    <div className="col-span-2 text-sm text-white/60 flex items-center gap-2">
                      <CalendarIcon className="w-3 h-3" />
                      {task.due_date ? format(parseISO(task.due_date), 'd MMM, yyyy', { locale: es }) : 'Sin fecha'}
                    </div>
                    <div className="col-span-2">
                      <StatusBadge status={task.status} />
                    </div>
                    <div className="col-span-2">
                      <PriorityBadge priority={task.priority} />
                    </div>
                    <div className="col-span-1 flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => toggleStatus(task.id)} title="Completar" className="p-1.5 hover:bg-cyan-500/20 rounded text-white/50 hover:text-cyan-400 transition-colors">
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => deleteTask(task.id)} title="Eliminar" className="p-1.5 hover:bg-red-500/20 rounded text-white/50 hover:text-red-400 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
                {filteredTasks.length === 0 && (
                  <div className="py-20 text-center">
                    <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Search className="w-8 h-8 text-white/20" />
                    </div>
                    <div className="text-white/40">No se encontraron tareas con estos filtros</div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {view === 'calendar' && (
            <motion.div
              key="calendar"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {renderCalendar()}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* New Task Modal */}
      <AnimatePresence>
        {newTaskOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setNewTaskOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }} 
              animate={{ scale: 1, opacity: 1, y: 0 }} 
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-[#0F1115] border border-white/10 rounded-2xl p-6 shadow-2xl shadow-black/50"
            >
              <h2 className="text-xl font-bold mb-6">{editTaskId ? 'Editar Tarea' : 'Crear Nueva Tarea'}</h2>
              <form onSubmit={addTask} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-white/40 mb-1.5 uppercase tracking-wide">Título</label>
                  <input 
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2.5 focus:border-cyan-500/50 focus:outline-none transition-colors"
                    placeholder="¿Qué necesitas hacer?"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-white/40 mb-1.5 uppercase tracking-wide">Descripción</label>
                  <textarea 
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2.5 focus:border-cyan-500/50 focus:outline-none transition-colors h-24 resize-none"
                    placeholder="Añadir detalles..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-white/40 mb-1.5 uppercase tracking-wide">Fecha Vencimiento</label>
                    <input 
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2.5 focus:border-cyan-500/50 focus:outline-none transition-colors text-white/80"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-white/40 mb-1.5 uppercase tracking-wide">Prioridad</label>
                    <select 
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as Priority)}
                      className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2.5 focus:border-cyan-500/50 focus:outline-none transition-colors text-white/80 appearance-none"
                    >
                      <option value="High">Alta</option>
                      <option value="Medium">Media</option>
                      <option value="Low">Baja</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setNewTaskOpen(false)}
                    className="flex-1 py-2.5 rounded-lg border border-white/10 hover:bg-white/5 transition-colors text-sm font-medium"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    className="flex-1 py-2.5 rounded-lg bg-cyan-500 text-black font-bold hover:bg-cyan-400 transition-colors text-sm shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                  >
                    Guardar Tarea
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
