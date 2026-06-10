import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { supabase } from '../../../../supabase.client';

@Component({
  selector: 'app-student-examen',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-examen.html',
  styleUrls: ['./student-examen.css'],
})
export class StudentExamenComponent implements OnInit {
  usuarioId: string = '';
  modulosAlumno: any[] = [];
  examenesDisponibles: any[] = [];
  examenesRespondidos: any[] = [];
  habilidadesExamen: any[] = [];

  loading: boolean = true;
  presentandoExamen: boolean = false;
  examenSeleccionado: any = null;

  respuestas = {
    reading: '',
    writing: '',
    listening: '',
    speaking: '',
  };

  constructor(private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.cargarExamenesAlumno();
  }

  async cargarExamenesAlumno() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      this.loading = false;
      return;
    }

    this.usuarioId = user.id;

    await this.obtenerMisModulos();
    await this.obtenerExamenesRespondidos();

    this.loading = false;
    this.cdr.detectChanges();
  }

  async obtenerMisModulos() {
    const { data, error } = await supabase
      .from('modulo_alumnos')
      .select(
        `
        *,
        modulos(*)
      `,
      )
      .eq('alumno_id', this.usuarioId);

    if (error) {
      console.log('Error al obtener módulos:', error);
      return;
    }

    this.modulosAlumno = data || [];
    await this.obtenerExamenesDisponibles();
  }

  async obtenerExamenesDisponibles() {
    const idsModulos = this.modulosAlumno.map((item) => item.modulos.id);

    if (idsModulos.length === 0) {
      this.examenesDisponibles = [];
      return;
    }

    const { data, error } = await supabase
      .from('examenes_finales')
      .select('*')
      .in('modulo_id', idsModulos)
      .eq('estado', 'Activo');

    if (error) {
      console.log('Error al obtener exámenes:', error);
      return;
    }

    this.examenesDisponibles = data || [];
  }

  async obtenerExamenesRespondidos() {
    const { data, error } = await supabase
      .from('respuestas_examen')
      .select('examen_id')
      .eq('alumno_id', this.usuarioId);

    if (error) {
      console.log('Error al obtener exámenes respondidos:', error);
      return;
    }

    this.examenesRespondidos = data || [];
  }

  examenYaRespondido(examenId: any) {
    return this.examenesRespondidos.some((item) => String(item.examen_id) === String(examenId));
  }

  obtenerNombreModulo(moduloId: any) {
    const item = this.modulosAlumno.find(
      (registro) => String(registro.modulos.id) === String(moduloId),
    );

    return item ? item.modulos.nombre : 'Módulo no encontrado';
  }

  totalPuntajeExamen(examen: any) {
    return (
      Number(examen.puntaje_reading || 0) +
      Number(examen.puntaje_writing || 0) +
      Number(examen.puntaje_listening || 0) +
      Number(examen.puntaje_speaking || 0)
    );
  }

  async presentarExamen(examen: any) {
    if (this.examenYaRespondido(examen.id)) {
      Swal.fire({
        title: 'Examen ya enviado',
        text: 'Este examen ya fue respondido anteriormente.',
        icon: 'info',
        confirmButtonColor: '#4f46e5',
      });
      return;
    }

    this.examenSeleccionado = examen;

    await this.obtenerHabilidadesExamen(examen.id);

    if (this.habilidadesExamen.length === 0) {
      Swal.fire({
        title: 'Examen no configurado',
        text: 'Este examen aún no tiene habilidades configuradas.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });
      return;
    }

    this.presentandoExamen = true;

    this.respuestas = {
      reading: '',
      writing: '',
      listening: '',
      speaking: '',
    };

    this.cdr.detectChanges();
  }

  async obtenerHabilidadesExamen(examenId: number) {
    const { data, error } = await supabase
      .from('examen_habilidades')
      .select('*')
      .eq('examen_id', examenId)
      .order('id', { ascending: true });

    if (error) {
      console.log('Error al obtener habilidades:', error);
      this.habilidadesExamen = [];
      return;
    }

    this.habilidadesExamen = data || [];
  }

  obtenerHabilidad(nombre: string) {
    return this.habilidadesExamen.find(
      (item) => item.habilidad?.toLowerCase() === nombre.toLowerCase(),
    );
  }

  cancelarPresentacion() {
    this.presentandoExamen = false;
    this.examenSeleccionado = null;
    this.habilidadesExamen = [];

    this.respuestas = {
      reading: '',
      writing: '',
      listening: '',
      speaking: '',
    };
  }

  async enviarExamen() {
    if (
      !this.respuestas.reading ||
      !this.respuestas.writing ||
      !this.respuestas.listening ||
      !this.respuestas.speaking
    ) {
      Swal.fire({
        title: 'Respuestas incompletas',
        text: 'Completa las cuatro habilidades antes de enviar el examen.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });
      return;
    }

    const confirmacion = await Swal.fire({
      title: '¿Enviar examen?',
      text: 'Una vez enviado, tus respuestas quedarán registradas.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, enviar',
      cancelButtonText: 'Revisar',
      confirmButtonColor: '#4f46e5',
      cancelButtonColor: '#6b7280',
    });

    if (!confirmacion.isConfirmed) return;

    const { error: errorRespuestas } = await supabase.from('respuestas_examen').insert([
      {
        examen_id: this.examenSeleccionado.id,
        alumno_id: this.usuarioId,
        respuesta_reading: this.respuestas.reading,
        respuesta_writing: this.respuestas.writing,
        respuesta_listening: this.respuestas.listening,
        respuesta_speaking: this.respuestas.speaking,
      },
    ]);

    if (errorRespuestas) {
      console.log('Error al guardar respuestas:', errorRespuestas);

      Swal.fire({
        title: 'Error',
        text: 'No se pudieron guardar tus respuestas.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
      return;
    }

    await supabase.from('resultados_examen').insert([
      {
        examen_id: this.examenSeleccionado.id,
        alumno_id: this.usuarioId,
        calificacion: 0,
        nivel_obtenido: 'Pendiente',
        estado: 'Pendiente de revisión',
      },
    ]);

    await Swal.fire({
      title: 'Examen enviado',
      text: 'Tus respuestas fueron registradas correctamente.',
      icon: 'success',
      confirmButtonColor: '#4f46e5',
    });

    this.cancelarPresentacion();
    await this.cargarExamenesAlumno();
    this.cdr.detectChanges();
  }
}
