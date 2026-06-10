import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { supabase } from '../../../../supabase.client';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-admin-modulos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-modulos.html',
  styleUrls: ['./admin-modulos.css'],
})
export class AdminModulosComponent implements OnInit {
  modulos: any[] = [];

  alumnos: any[] = [];
  alumnosFiltrados: any[] = [];
  alumnosInscritos: any[] = [];

  busquedaAlumno: string = '';
  alumnosSeleccionados: string[] = [];

  mostrarFormularioModulo: boolean = false;
  mostrarModalAlumnos: boolean = false;
  mostrarModalInscritos: boolean = false;

  moduloSeleccionado: any = null;

  ordenamiento: string = 'fecha';
  modoEdicion: boolean = false;
  moduloEditandoId: string = '';

  busquedaModulo: string = '';
  filtroEstado: string = 'Todos';
  modulosFiltrados: any[] = [];

  diasDisponibles: string[] = [
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
    'Domingo',
  ];

  diasSeleccionados: string[] = [];

  mostrarModalDetalles: boolean = false;

  nuevoModulo = {
    numero_curso: '',
    nombre: '',
    nivel: '',
    descripcion: '',
    instructor: '',
    dias: '',
    horario: '',
    hora_inicio: '',
    hora_fin: '',
    fecha_inicio: '',
    fecha_fin: '',
    duracion: '',
    modalidad: '',
    periodo: '',
    estado: 'Activo',
    tiene_cupo_maximo: false,
    cupo_maximo: '',
  };

  constructor(private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.obtenerModulos();
    await this.obtenerAlumnos();
  }

  async obtenerModulos() {
    const { data, error } = await supabase
      .from('modulos')
      .select('*')
      .order('fecha_creacion', { ascending: false });

    if (error) {
      console.log('Error al obtener módulos:', error);
      return;
    }

    const modulosBase = data || [];

    for (const modulo of modulosBase) {
      const { count } = await supabase
        .from('modulo_alumnos')
        .select('*', { count: 'exact', head: true })
        .eq('modulo_id', modulo.id);

      modulo.total_inscritos = count || 0;
    }

    this.modulos = modulosBase;
    this.modulosFiltrados = this.modulos;
    this.filtrarModulos();
    this.cdr.detectChanges();
  }

  async obtenerAlumnos() {
    const { data, error } = await supabase.from('usuarios').select('*').eq('rol', 'alumno');

    if (error) {
      console.log('Error al obtener alumnos:', error);
      return;
    }

    this.alumnos = data || [];
    this.alumnosFiltrados = this.alumnos;
    this.cdr.detectChanges();
  }

  limpiarFormularioModulo() {
    this.nuevoModulo = {
      numero_curso: '',
      nombre: '',
      nivel: '',
      descripcion: '',
      instructor: '',
      dias: '',
      horario: '',
      fecha_inicio: '',
      fecha_fin: '',
      duracion: '',
      modalidad: '',
      estado: 'Activo',
      hora_inicio: '',
      hora_fin: '',
      tiene_cupo_maximo: false,
      cupo_maximo: '',
      periodo: '',
    };

    this.modoEdicion = false;
    this.moduloEditandoId = '';
  }

  mostrarFormularioCrear() {
    this.mostrarFormularioModulo = true;
    this.limpiarFormularioModulo();
  }

  editarModulo(modulo: any) {
    this.mostrarFormularioModulo = true;
    this.modoEdicion = true;
    this.moduloEditandoId = modulo.id;

    this.nuevoModulo = {
      numero_curso: modulo.numero_curso || '',
      nombre: modulo.nombre || '',
      nivel: modulo.nivel || '',
      descripcion: modulo.descripcion || '',
      instructor: modulo.instructor || '',
      dias: modulo.dias || '',
      horario: modulo.horario || '',
      fecha_inicio: modulo.fecha_inicio || '',
      fecha_fin: modulo.fecha_fin || '',
      duracion: modulo.duracion || '',
      modalidad: modulo.modalidad || '',
      estado: modulo.estado || 'Activo',

      /* Nuevos campos */
      hora_inicio: modulo.hora_inicio || '',
      hora_fin: modulo.hora_fin || '',
      tiene_cupo_maximo: modulo.tiene_cupo_maximo || false,
      cupo_maximo: modulo.cupo_maximo || '',
      periodo: modulo.periodo || '',
    };

    /* Cargar los días seleccionados */
    this.diasSeleccionados = modulo.dias ? modulo.dias.split(', ') : [];

    this.cdr.detectChanges();
  }

  async cancelarModulo() {
    const result = await Swal.fire({
      title: '¿Cancelar?',
      text: 'Los cambios no guardados se perderán.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, cancelar',
      cancelButtonText: 'Continuar editando',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6366f1',
    });

    if (result.isConfirmed) {
      this.mostrarFormularioModulo = false;
      this.limpiarFormularioModulo();
      this.cdr.detectChanges();
    }
  }

  /* Validar número de curso repetido */
  async existeNumeroCurso(numeroCurso: string) {
    let query = supabase.from('modulos').select('id').eq('numero_curso', numeroCurso);

    if (this.modoEdicion) {
      query = query.neq('id', this.moduloEditandoId);
    }

    const { data, error } = await query;

    if (error) {
      console.log('Error al validar número de curso:', error);
      return false;
    }

    return data.length > 0;
  }

  async guardarModulo() {
    if (!this.nuevoModulo.numero_curso || !this.nuevoModulo.nombre || !this.nuevoModulo.nivel) {
      Swal.fire({
        title: 'Campos requeridos',
        text: 'Completa los datos obligatorios.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });
      return;
    }

    if (this.nuevoModulo.tiene_cupo_maximo && !this.nuevoModulo.cupo_maximo) {
      Swal.fire({
        title: 'Cupo máximo requerido',
        text: 'Ingresa el número máximo de alumnos o desactiva la opción de cupo máximo.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });
      return;
    }

    const numeroRepetido = await this.existeNumeroCurso(this.nuevoModulo.numero_curso);

    if (numeroRepetido) {
      Swal.fire({
        title: 'Número de curso repetido',
        text: 'Ya existe un módulo registrado con ese número de curso.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });

      return;
    }

    const moduloGuardar = {
      ...this.nuevoModulo,
      cupo_maximo: this.nuevoModulo.tiene_cupo_maximo ? Number(this.nuevoModulo.cupo_maximo) : null,
    };

    const estabaEditando = this.modoEdicion;
    let error;

    if (this.modoEdicion) {
      const respuesta = await supabase
        .from('modulos')
        .update(moduloGuardar)
        .eq('id', this.moduloEditandoId);

      error = respuesta.error;
    } else {
      const respuesta = await supabase.from('modulos').insert([
        {
          ...moduloGuardar,
          fecha_creacion: new Date().toISOString(),
        },
      ]);

      error = respuesta.error;
    }

    if (error) {
      console.log(error);

      Swal.fire({
        title: 'Error',
        text: 'No se pudo guardar la información del módulo.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
      return;
    }

    await this.obtenerModulos();

    this.mostrarFormularioModulo = false;
    this.limpiarFormularioModulo();
    this.cdr.detectChanges();

    await Swal.fire({
      title: estabaEditando ? 'Módulo actualizado' : 'Módulo creado',
      text: 'La información se guardó correctamente.',
      icon: 'success',
      confirmButtonColor: '#4f46e5',
    });
  }

  cambiarEstadoCupo() {
    if (!this.nuevoModulo.tiene_cupo_maximo) {
      this.nuevoModulo.cupo_maximo = '';
    }
  }

  async eliminarModulo(id: number) {
    const result = await Swal.fire({
      title: '¿Eliminar módulo?',
      text: 'Esta acción no se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
    });

    if (!result.isConfirmed) return;

    const { error } = await supabase.from('modulos').delete().eq('id', id);

    if (error) {
      Swal.fire({
        title: 'Error',
        text: 'No se pudo eliminar el módulo.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
      return;
    }

    await this.obtenerModulos();

    Swal.fire({
      title: 'Eliminado',
      text: 'El módulo fue eliminado correctamente.',
      icon: 'success',
      confirmButtonColor: '#4f46e5',
    });
  }

  ordenarModulos() {
    if (this.ordenamiento === 'numero') {
      this.modulosFiltrados.sort((a, b) => Number(a.numero_curso) - Number(b.numero_curso));
    }

    if (this.ordenamiento === 'nombre') {
      this.modulosFiltrados.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
    }

    if (this.ordenamiento === 'fecha') {
      this.modulosFiltrados.sort(
        (a, b) => new Date(b.fecha_creacion).getTime() - new Date(a.fecha_creacion).getTime(),
      );
    }

    this.cdr.detectChanges();
  }

  async obtenerAlumnosInscritosModulo(moduloId: number) {
    const { data, error } = await supabase
      .from('modulo_alumnos')
      .select(
        `
        alumno_id,
        usuarios (
          id,
          nombre,
          apellido,
          email,
          rol
        )
      `,
      )
      .eq('modulo_id', moduloId);

    if (error) {
      console.log('Error al obtener inscritos:', error);
      this.alumnosInscritos = [];
      return;
    }

    this.alumnosInscritos = data || [];
  }

  async abrirModalAlumnos(modulo: any) {
    this.moduloSeleccionado = modulo;
    this.busquedaAlumno = '';
    this.alumnosSeleccionados = [];

    await this.obtenerAlumnos();
    await this.obtenerAlumnosInscritosModulo(modulo.id);

    const idsInscritos = this.alumnosInscritos.map((item) => item.alumno_id);

    this.alumnosFiltrados = this.alumnos.filter((alumno) => !idsInscritos.includes(alumno.id));

    this.mostrarModalAlumnos = true;

    this.cdr.detectChanges();
  }

  cerrarModalAlumnos() {
    this.mostrarModalAlumnos = false;
    this.moduloSeleccionado = null;
    this.alumnosSeleccionados = [];
    this.busquedaAlumno = '';
    this.alumnosFiltrados = [];
    this.cdr.detectChanges();
  }

  buscarAlumnoModal() {
    const texto = this.busquedaAlumno.toLowerCase();
    const idsInscritos = this.alumnosInscritos.map((item) => item.alumno_id);

    this.alumnosFiltrados = this.alumnos.filter((alumno) => {
      const nombreCompleto = alumno.nombre + ' ' + alumno.apellido + ' ' + alumno.email;

      return nombreCompleto.toLowerCase().includes(texto) && !idsInscritos.includes(alumno.id);
    });
  }

  seleccionarAlumno(alumnoId: string) {
    if (this.alumnosSeleccionados.includes(alumnoId)) {
      this.alumnosSeleccionados = this.alumnosSeleccionados.filter((id) => id !== alumnoId);
    } else {
      this.alumnosSeleccionados.push(alumnoId);
    }
  }

  alumnoEstaSeleccionado(alumnoId: string) {
    return this.alumnosSeleccionados.includes(alumnoId);
  }

  async guardarAlumnosModulo() {
    if (!this.moduloSeleccionado) return;

    if (this.alumnosSeleccionados.length === 0) {
      Swal.fire({
        title: 'Sin alumnos seleccionados',
        text: 'Selecciona al menos un alumno.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });

      return;
    }

    /* Obtener inscritos actuales */
    await this.obtenerAlumnosInscritosModulo(this.moduloSeleccionado.id);

    const idsInscritos = this.alumnosInscritos.map((item) => item.alumno_id);

    /* Filtrar solo alumnos que no estén inscritos */
    const alumnosNuevos = this.alumnosSeleccionados.filter((id) => !idsInscritos.includes(id));

    if (alumnosNuevos.length === 0) {
      Swal.fire({
        title: 'Alumnos ya inscritos',
        text: 'Los alumnos seleccionados ya pertenecen a este módulo.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });

      this.cerrarModalAlumnos();
      return;
    }

    /* Validar cupo máximo */
    if (this.moduloSeleccionado.tiene_cupo_maximo && this.moduloSeleccionado.cupo_maximo) {
      const cupo = Number(this.moduloSeleccionado.cupo_maximo);
      const inscritosActuales = this.moduloSeleccionado.total_inscritos || 0;

      if (inscritosActuales + alumnosNuevos.length > cupo) {
        Swal.fire({
          title: 'Cupo lleno',
          text: 'No puedes agregar más alumnos porque se supera el cupo máximo.',
          icon: 'warning',
          confirmButtonColor: '#4f46e5',
        });

        return;
      }
    }

    const registros = alumnosNuevos.map((alumnoId) => ({
      modulo_id: this.moduloSeleccionado.id,
      alumno_id: alumnoId,
    }));

    const { error } = await supabase.from('modulo_alumnos').insert(registros);

    if (error) {
      Swal.fire({
        title: 'Error',
        text: 'No se pudieron agregar los alumnos. Verifica que no estén inscritos previamente.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });

      return;
    }

    /* Cerrar modal */
    this.cerrarModalAlumnos();

    /* Actualizar módulos y contador */
    await this.obtenerModulos();

    this.cdr.detectChanges();

    await Swal.fire({
      title: 'Alumnos agregados',
      text: 'Los alumnos fueron inscritos correctamente.',
      icon: 'success',
      confirmButtonColor: '#4f46e5',
    });
  }

  async abrirModalInscritos(modulo: any) {
    this.moduloSeleccionado = modulo;
    await this.obtenerAlumnosInscritosModulo(modulo.id);
    this.mostrarModalInscritos = true;
    this.cdr.detectChanges();
  }

  cerrarModalInscritos() {
    this.mostrarModalInscritos = false;
    this.moduloSeleccionado = null;
    this.alumnosInscritos = [];
  }

  colorEstadoModulo(estado: string) {
    switch (estado) {
      case 'Activo':
        return 'bg-green-100 text-green-700';
      case 'Inactivo':
        return 'bg-red-100 text-red-700';
      case 'En curso':
        return 'bg-blue-100 text-blue-700';
      case 'Finalizado':
        return 'bg-gray-200 text-gray-700';
      case 'Lleno':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  }

  async eliminarAlumnoDelModulo(alumnoId: string) {
    if (!this.moduloSeleccionado) return;

    const result = await Swal.fire({
      title: '¿Eliminar alumno del módulo?',
      text: 'El alumno dejará de estar inscrito en este módulo.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
    });

    if (!result.isConfirmed) return;

    const { error } = await supabase
      .from('modulo_alumnos')
      .delete()
      .eq('modulo_id', this.moduloSeleccionado.id)
      .eq('alumno_id', alumnoId);

    if (error) {
      Swal.fire({
        title: 'Error',
        text: 'No se pudo eliminar al alumno del módulo.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });

      return;
    }

    /* Recargar inscritos */
    await this.obtenerAlumnosInscritosModulo(this.moduloSeleccionado.id);

    /* Actualizar contador de la tarjeta */
    await this.obtenerModulos();

    this.cdr.detectChanges();

    Swal.fire({
      title: 'Alumno eliminado',
      text: 'El alumno fue retirado del módulo correctamente.',
      icon: 'success',
      confirmButtonColor: '#4f46e5',
    });
  }

  /* Filtrar módulos */
  filtrarModulos() {
    const texto = this.busquedaModulo.toLowerCase();

    this.modulosFiltrados = this.modulos.filter((modulo) => {
      const coincideTexto =
        modulo.nombre?.toLowerCase().includes(texto) ||
        modulo.nivel?.toLowerCase().includes(texto) ||
        modulo.instructor?.toLowerCase().includes(texto);

      const coincideEstado = this.filtroEstado === 'Todos' || modulo.estado === this.filtroEstado;

      return coincideTexto && coincideEstado;
    });

    this.cdr.detectChanges();
    this.ordenarModulos();
  }

  /* Seleccionar días */
  seleccionarDia(dia: string) {
    if (this.diasSeleccionados.includes(dia)) {
      this.diasSeleccionados = this.diasSeleccionados.filter((d) => d !== dia);
    } else {
      this.diasSeleccionados.push(dia);
    }

    this.nuevoModulo.dias = this.diasSeleccionados.join(', ');
  }

  /* Seleccionar todos los días */
  seleccionarTodosDias(event: any) {
    if (event.target.checked) {
      this.diasSeleccionados = [...this.diasDisponibles];
    } else {
      this.diasSeleccionados = [];
    }

    this.nuevoModulo.dias = this.diasSeleccionados.join(', ');
  }

  /* Verificar día seleccionado */
  diaSeleccionado(dia: string) {
    return this.diasSeleccionados.includes(dia);
  }

  /* Generar horario y duración */
  generarHorario() {
    if (!this.nuevoModulo.hora_inicio || !this.nuevoModulo.hora_fin) return;

    this.nuevoModulo.horario = this.nuevoModulo.hora_inicio + ' - ' + this.nuevoModulo.hora_fin;

    const [hInicio, mInicio] = this.nuevoModulo.hora_inicio.split(':').map(Number);
    const [hFin, mFin] = this.nuevoModulo.hora_fin.split(':').map(Number);

    const inicioMinutos = hInicio * 60 + mInicio;
    const finMinutos = hFin * 60 + mFin;

    const diferencia = finMinutos - inicioMinutos;

    if (diferencia <= 0) {
      this.nuevoModulo.duracion = '';
      Swal.fire({
        title: 'Horario incorrecto',
        text: 'La hora final debe ser mayor que la hora de inicio.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });
      return;
    }

    const horas = Math.floor(diferencia / 60);
    const minutos = diferencia % 60;

    if (horas > 0 && minutos > 0) {
      this.nuevoModulo.duracion = `${horas} horas ${minutos} minutos`;
    } else if (horas > 0) {
      this.nuevoModulo.duracion = `${horas} horas`;
    } else {
      this.nuevoModulo.duracion = `${minutos} minutos`;
    }
  }

  /* Progreso de ocupación */
  porcentajeOcupacion(modulo: any) {
    if (!modulo.tiene_cupo_maximo || !modulo.cupo_maximo) return 0;

    return Math.min(Math.round((modulo.total_inscritos / modulo.cupo_maximo) * 100), 100);
  }

  /* Abrir detalles */
  abrirModalDetalles(modulo: any) {
    this.moduloSeleccionado = modulo;
    this.mostrarModalDetalles = true;
  }

  /* Cerrar detalles */
  cerrarModalDetalles() {
    this.mostrarModalDetalles = false;
    this.moduloSeleccionado = null;
  }

  /* Exportar inscritos en PDF */
  async exportarPDF(modulo: any) {
    await this.obtenerAlumnosInscritosModulo(modulo.id);

    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('EnglishTrack', 14, 18);

    doc.setFontSize(14);
    doc.text('Reporte de módulo', 14, 28);

    doc.setFontSize(10);
    doc.text(`Fecha de generación: ${new Date().toLocaleString()}`, 14, 36);

    autoTable(doc, {
      startY: 45,
      head: [['Dato', 'Información']],
      body: [
        ['Número de curso', modulo.numero_curso || 'No registrado'],
        ['Nombre del módulo', modulo.nombre || 'No registrado'],
        ['Nivel', modulo.nivel || 'No registrado'],
        ['Instructor', modulo.instructor || 'No registrado'],
        ['Periodo', modulo.periodo || 'No registrado'],
        ['Días', modulo.dias || 'No registrado'],
        ['Horario', modulo.horario || 'No registrado'],
        ['Duración', modulo.duracion || 'No registrada'],
        ['Modalidad', modulo.modalidad || 'No registrada'],
        ['Estado', modulo.estado || 'No registrado'],
        [
          'Cupo',
          modulo.tiene_cupo_maximo
            ? `${modulo.total_inscritos || 0} / ${modulo.cupo_maximo}`
            : 'Sin cupo máximo',
        ],
      ],
    });

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 10,
      head: [['Nombre', 'Apellido', 'Correo', 'Rol']],
      body: this.alumnosInscritos.map((item) => [
        item.usuarios?.nombre || '',
        item.usuarios?.apellido || '',
        item.usuarios?.email || '',
        item.usuarios?.rol || '',
      ]),
    });

    doc.save(`reporte_${modulo.nombre}.pdf`);
  }
}
