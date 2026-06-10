import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { StudentExamenComponent } from './componentes/student-examen/student-examen';
import { StudentResultadosComponent } from './componentes/student-resultados/student-resultados';

/* Módulos necesarios */
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

/* Supabase */
import { supabase } from '../../supabase.client';

import Swal from 'sweetalert2';

/* Dashboard alumno */
@Component({
  selector: 'app-student',
  standalone: true,
  imports: [CommonModule, StudentExamenComponent, StudentResultadosComponent],
  templateUrl: './student.html',
  styleUrls: ['./student.css'],
})
export class StudentComponent implements OnInit {
  /* Nombre del alumno */
  nombreUsuario: string = '';

  usuarioId: string = '';

  modulosAlumno: any[] = [];

  examenesDisponibles: any[] = [];

  /* Resumen del alumno */
  estadoExamen: string = 'Pendiente';
  nivelDetectado: string = 'Pendiente';
  resultadoFinal: string = '---';

  /* Control de secciones */
  seccion: string = 'inicio';

  /* Pantalla de carga */
  loading: boolean = true;

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  /* Cargar información automáticamente */
  async ngOnInit() {
    await this.cargarDatos();
  }

  /* Obtener datos */
  async cargarDatos() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      this.router.navigate(['/login']);
      return;
    }

    const { data: usuario } = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', user.id)
      .single();

    if (usuario) {
      this.nombreUsuario = usuario.nombre + ' ' + usuario.apellido;

      this.usuarioId = usuario.id;

      await this.obtenerMisModulos();

      await this.obtenerResumenAlumno();
    }

    this.loading = false;

    this.cdr.detectChanges();
  }

  /* Obtener módulos inscritos */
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

    this.cdr.detectChanges();
  }

  /* Obtener exámenes disponibles */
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

  /* Obtener resumen del resultado más reciente */
  async obtenerResumenAlumno() {
    const { data, error } = await supabase
      .from('resultados_examen')
      .select('*')
      .eq('alumno_id', this.usuarioId)
      .order('fecha_registro', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.log('Error al obtener resumen del alumno:', error);
      return;
    }

    if (!data) {
      this.estadoExamen = 'Pendiente';
      this.nivelDetectado = 'Pendiente';
      this.resultadoFinal = '---';
      return;
    }

    this.estadoExamen = data.estado || 'Pendiente';

    const promedio = Number(data.promedio || 0);

    if (promedio >= 90) {
      this.nivelDetectado = 'Avanzado';
    } else if (promedio >= 70) {
      this.nivelDetectado = 'Intermedio';
    } else {
      this.nivelDetectado = 'Básico';
    }

    this.resultadoFinal = promedio > 0 ? promedio.toFixed(2) : '---';

    this.cdr.detectChanges();
  }

  /* Cambiar sección */
  async cambiarSeccion(nombre: string) {
    this.seccion = nombre;

    if (nombre === 'inicio') {
      await this.obtenerResumenAlumno();
    }

    this.cdr.detectChanges();
  }

  /* Cerrar sesión */
  async logout() {
    const result = await Swal.fire({
      title: 'Cerrar sesión',
      text: '¿Deseas salir del sistema?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#4f46e5',
      cancelButtonColor: '#ef4444',
      confirmButtonText: 'Sí, salir',
      cancelButtonText: 'Cancelar',
    });

    if (!result.isConfirmed) return;

    await supabase.auth.signOut();

    this.router.navigate(['/login']);
  }
}
