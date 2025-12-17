import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Instalacion, Cliente } from '../types/database';
import { Plus, Search, Edit2, Trash2, X, UserCog } from 'lucide-react';

const LISTA_TECNICOS = [
  "Tecnico Juan",
  "Tecnico Pedro",
  "Tecnico Luis",
  "Tecnico Carlos",
  "Tecnico Ana"
];

export default function InstalacionesView() {
  const [instalaciones, setInstalaciones] = useState<(Instalacion & { cliente?: Cliente })[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingInstalacion, setEditingInstalacion] = useState<Instalacion | null>(null);

  const [formData, setFormData] = useState({
    id_cliente: '',
    fecha_programada: new Date().toISOString().split('T')[0],
    tecnico_asignado: '',
    observaciones: '',
    estado: 'Pendiente' as 'Pendiente' | 'Completada' | 'Cancelada',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [instalacionesRes, clientesRes] = await Promise.all([
        supabase.from('instalaciones').select('*').order('fecha_programada', { ascending: false }),
        supabase.from('clientes').select('*'),
      ]);

      if (instalacionesRes.error) throw instalacionesRes.error;
      if (clientesRes.error) throw clientesRes.error;

      const instalacionesConClientes = instalacionesRes.data.map((inst) => ({
        ...inst,
        cliente: clientesRes.data.find((c) => c.id === inst.id_cliente),
      }));

      setInstalaciones(instalacionesConClientes);
      setClientes(clientesRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingInstalacion) {
        const { error } = await supabase
          .from('instalaciones')
          .update(formData)
          .eq('id', editingInstalacion.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('instalaciones').insert(formData);
        if (error) throw error;
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving instalacion:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar esta instalación?')) return;
    try {
      const { error } = await supabase.from('instalaciones').delete().eq('id', id);
      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting instalacion:', error);
    }
  };

  const openEditModal = (instalacion: Instalacion) => {
    setEditingInstalacion(instalacion);
    setFormData({
      id_cliente: instalacion.id_cliente,
      fecha_programada: instalacion.fecha_programada,
      tecnico_asignado: instalacion.tecnico_asignado,
      observaciones: instalacion.observaciones || '',
      estado: instalacion.estado,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      id_cliente: '',
      fecha_programada: new Date().toISOString().split('T')[0],
      tecnico_asignado: '',
      observaciones: '',
      estado: 'Pendiente',
    });
    setEditingInstalacion(null);
  };

  const filteredInstalaciones = instalaciones.filter((inst) =>
    (inst.cliente &&
      `${inst.cliente.nombres} ${inst.cliente.apellidos}`.toLowerCase().includes(searchTerm.toLowerCase())) ||
    inst.tecnico_asignado.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'Pendiente': return 'bg-yellow-100 text-yellow-800';
      case 'Completada': return 'bg-green-100 text-green-800';
      case 'Cancelada': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) return <div className="p-8">Cargando instalaciones...</div>;

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Programación de Instalaciones</h1>
        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" /> Nueva Instalación
        </button>
      </div>

      <div className="mb-6 relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Buscar por cliente o técnico..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
        />
      </div>

      <div className="grid gap-4">
        {filteredInstalaciones.map((instalacion) => (
          <div key={instalacion.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {instalacion.cliente ? `${instalacion.cliente.nombres} ${instalacion.cliente.apellidos}` : 'Cliente Desconocido'}
                  </h3>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getEstadoColor(instalacion.estado)}`}>
                    {instalacion.estado}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-gray-600">
                  <p className="flex items-center gap-2">
                    <UserCog className="w-4 h-4 text-gray-400" /> 
                    <span className="font-medium">Técnico:</span> {instalacion.tecnico_asignado}
                  </p>
                  <p><span className="font-medium">Fecha Programada:</span> {new Date(instalacion.fecha_programada).toLocaleDateString()}</p>
                  {instalacion.observaciones && <p><span className="font-medium">Obs:</span> {instalacion.observaciones}</p>}
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openEditModal(instalacion)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(instalacion.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6">
            <h2 className="text-2xl font-bold mb-6">{editingInstalacion ? 'Editar' : 'Nueva'} Instalación</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Cliente</label>
                <select
                  required
                  value={formData.id_cliente}
                  onChange={(e) => setFormData({ ...formData, id_cliente: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                >
                  <option value="">Seleccionar...</option>
                  {clientes.map(c => (
                    <option key={c.id} value={c.id}>{c.nombres} {c.apellidos} - {c.dni}</option>
                  ))}
                </select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Fecha Programada</label>
                  <input
                    type="date"
                    required
                    value={formData.fecha_programada}
                    onChange={(e) => setFormData({ ...formData, fecha_programada: e.target.value })}
                    className="w-full p-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Estado</label>
                  <select
                    value={formData.estado}
                    onChange={(e) => setFormData({ ...formData, estado: e.target.value as any })}
                    className="w-full p-2 border rounded-lg"
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="Completada">Completada</option>
                    <option value="Cancelada">Cancelada</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Técnico Asignado</label>
                <select
                  required
                  value={formData.tecnico_asignado}
                  onChange={(e) => setFormData({ ...formData, tecnico_asignado: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                >
                  <option value="">Seleccionar técnico...</option>
                  {LISTA_TECNICOS.map((tec) => (
                    <option key={tec} value={tec}>{tec}</option>
                  ))}
                  <option value="Por asignar">Por asignar (Pendiente)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Observaciones</label>
                <textarea
                  value={formData.observaciones}
                  onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                  rows={2}
                />
              </div>
              <div className="flex gap-3 justify-end pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}