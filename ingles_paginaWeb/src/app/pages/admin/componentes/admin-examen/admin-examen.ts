import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { supabase } from '../../../../supabase.client';
import { AdminExamenHabilidadesComponent } from '../admin-examen-habilidades/admin-examen-habilidades';

@Component({
  selector: 'app-admin-examen',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminExamenHabilidadesComponent],
  templateUrl: './admin-examen.html',
  styleUrls: ['./admin-examen.css'],
})
export class AdminExamenComponent implements OnInit {
  examenes: any[] = [];
  modulos: any[] = [];

  mostrarFormulario: boolean = false;
  modoEdicion: boolean = false;
  examenEditandoId: string = '';

  mostrarHabilidades: boolean = false;
  examenSeleccionado: any = null;

  nuevoExamen = {
    titulo: '',
    descripcion: '',
    instrucciones: '',
    fecha_aplicacion: '',
    estado: 'Inactivo',
    modulo_id: '',
    puntaje_reading: 25,
    puntaje_writing: 25,
    puntaje_listening: 25,
    puntaje_speaking: 25,
  };

  constructor(private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.obtenerExamenes();
    await this.obtenerModulos();
  }

  async obtenerExamenes() {
    const { data, error } = await supabase
      .from('examenes_finales')
      .select('*')
      .order('fecha_creacion', { ascending: false });

    if (error) {
      console.log('Error al obtener exámenes:', error);
      return;
    }

    this.examenes = data || [];
    this.cdr.detectChanges();
  }

  async obtenerModulos() {
    const { data, error } = await supabase
      .from('modulos')
      .select('id, numero_curso, nombre, nivel')
      .order('numero_curso', { ascending: true });

    if (error) {
      console.log('Error al obtener módulos:', error);
      return;
    }

    this.modulos = data || [];
    this.cdr.detectChanges();
  }

  limpiarFormularioExamen() {
    this.nuevoExamen = {
      titulo: '',
      descripcion: '',
      instrucciones: '',
      fecha_aplicacion: '',
      estado: 'Inactivo',
      modulo_id: '',
      puntaje_reading: 25,
      puntaje_writing: 25,
      puntaje_listening: 25,
      puntaje_speaking: 25,
    };

    this.modoEdicion = false;
    this.examenEditandoId = '';
  }

  mostrarFormularioCrear() {
    this.mostrarFormulario = true;
    this.limpiarFormularioExamen();
  }

  editarExamen(examen: any) {
    this.mostrarFormulario = true;
    this.modoEdicion = true;
    this.examenEditandoId = examen.id;

    this.nuevoExamen = {
      titulo: examen.titulo || '',
      descripcion: examen.descripcion || '',
      instrucciones: examen.instrucciones || '',
      fecha_aplicacion: examen.fecha_aplicacion || '',
      estado: examen.estado || 'Inactivo',
      modulo_id: examen.modulo_id ? String(examen.modulo_id) : '',
      puntaje_reading: examen.puntaje_reading || 25,
      puntaje_writing: examen.puntaje_writing || 25,
      puntaje_listening: examen.puntaje_listening || 25,
      puntaje_speaking: examen.puntaje_speaking || 25,
    };

    this.cdr.detectChanges();
  }

  async cancelarExamen() {
    const result = await Swal.fire({
      title: '¿Cancelar?',
      text: 'Los datos escritos se perderán.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, cancelar',
      cancelButtonText: 'Continuar editando',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6366f1',
    });

    if (!result.isConfirmed) return;

    this.mostrarFormulario = false;
    this.limpiarFormularioExamen();
    this.cdr.detectChanges();

    await Swal.fire({
      title: 'Cancelado',
      text: 'La creación o edición del examen fue cancelada.',
      icon: 'success',
      confirmButtonColor: '#4f46e5',
    });
  }

  totalPuntaje() {
    return (
      Number(this.nuevoExamen.puntaje_reading) +
      Number(this.nuevoExamen.puntaje_writing) +
      Number(this.nuevoExamen.puntaje_listening) +
      Number(this.nuevoExamen.puntaje_speaking)
    );
  }

  totalPuntajeExamen(examen: any) {
    return (
      Number(examen.puntaje_reading || 0) +
      Number(examen.puntaje_writing || 0) +
      Number(examen.puntaje_listening || 0) +
      Number(examen.puntaje_speaking || 0)
    );
  }

  obtenerNombreModulo(moduloId: any) {
    const modulo = this.modulos.find((m) => String(m.id) === String(moduloId));

    if (!modulo) {
      return 'No asignado';
    }

    return `Curso #${modulo.numero_curso} - ${modulo.nombre}`;
  }

  async guardarExamen() {
    if (
      !this.nuevoExamen.titulo ||
      !this.nuevoExamen.fecha_aplicacion ||
      !this.nuevoExamen.modulo_id
    ) {
      Swal.fire({
        title: 'Campos requeridos',
        text: 'Ingresa el título, la fecha de aplicación y selecciona un módulo.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });
      return;
    }

    const examenGuardar = {
      ...this.nuevoExamen,
      modulo_id: Number(this.nuevoExamen.modulo_id),
    };

    const estabaEditando = this.modoEdicion;
    let error;

    if (this.modoEdicion) {
      const respuesta = await supabase
        .from('examenes_finales')
        .update(examenGuardar)
        .eq('id', this.examenEditandoId);

      error = respuesta.error;
    } else {
      const respuesta = await supabase.from('examenes_finales').insert([
        {
          ...examenGuardar,
        },
      ]);

      error = respuesta.error;
    }

    if (error) {
      console.log('Error al guardar examen:', error);

      Swal.fire({
        title: 'Error',
        text: 'No se pudo guardar el examen.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
      return;
    }

    await this.obtenerExamenes();

    this.mostrarFormulario = false;
    this.limpiarFormularioExamen();
    this.cdr.detectChanges();

    await Swal.fire({
      title: estabaEditando ? 'Examen actualizado' : 'Examen creado',
      text: 'La información se guardó correctamente.',
      icon: 'success',
      confirmButtonColor: '#4f46e5',
    });
  }

  async cambiarEstadoExamen(examen: any) {
    const nuevoEstado = examen.estado === 'Activo' ? 'Inactivo' : 'Activo';

    const result = await Swal.fire({
      title: nuevoEstado === 'Activo' ? '¿Activar examen?' : '¿Desactivar examen?',
      text:
        nuevoEstado === 'Activo'
          ? 'El examen estará disponible para los alumnos del módulo asignado.'
          : 'El examen dejará de estar disponible.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: nuevoEstado === 'Activo' ? 'Activar' : 'Desactivar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#4f46e5',
      cancelButtonColor: '#6b7280',
    });

    if (!result.isConfirmed) return;

    const { error } = await supabase
      .from('examenes_finales')
      .update({ estado: nuevoEstado })
      .eq('id', examen.id);

    if (error) {
      Swal.fire({
        title: 'Error',
        text: 'No se pudo cambiar el estado del examen.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
      return;
    }

    await this.obtenerExamenes();

    Swal.fire({
      title: 'Estado actualizado',
      text: `El examen ahora está ${nuevoEstado}.`,
      icon: 'success',
      confirmButtonColor: '#4f46e5',
    });
  }

  async eliminarExamen(id: number) {
    const result = await Swal.fire({
      title: '¿Eliminar examen?',
      text: 'Esta acción no se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
    });

    if (!result.isConfirmed) return;

    const { error } = await supabase.from('examenes_finales').delete().eq('id', id);

    if (error) {
      Swal.fire({
        title: 'Error',
        text: 'No se pudo eliminar el examen.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
      return;
    }

    await this.obtenerExamenes();

    Swal.fire({
      title: 'Examen eliminado',
      text: 'El examen fue eliminado correctamente.',
      icon: 'success',
      confirmButtonColor: '#4f46e5',
    });
  }

  abrirHabilidades(examen: any) {
    this.examenSeleccionado = examen;
    this.mostrarHabilidades = true;
  }

  cerrarHabilidades() {
    this.examenSeleccionado = null;
    this.mostrarHabilidades = false;
  }

  colorEstado(estado: string) {
    return estado === 'Activo' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700';
  }
}
