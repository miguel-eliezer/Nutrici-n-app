from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE
import docx2pdf
import os

def set_paragraph_spacing(paragraph, space_after=Pt(6), line_spacing=1.15):
    paragraph.paragraph_format.space_after = space_after
    paragraph.paragraph_format.line_spacing = line_spacing

def add_heading_custom(doc, text, level=1):
    """Add a heading with consistent formatting."""
    if level == 1:
        style = 'Heading 1'
        font_size = Pt(14)
    elif level == 2:
        style = 'Heading 2'
        font_size = Pt(12)
    else:
        style = 'Heading 3'
        font_size = Pt(11)
    
    p = doc.add_heading(text, level=level)
    for run in p.runs:
        run.font.name = 'Times New Roman'
        run.font.size = font_size
        run.font.bold = True
        run.font.color.rgb = RGBColor(0, 0, 0)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    set_paragraph_spacing(p, space_after=Pt(8))
    return p

def add_paragraph_custom(doc, text, bold=False, italic=False, first_line_indent=True, alignment=WD_ALIGN_PARAGRAPH.JUSTIFY):
    """Add a paragraph with consistent formatting."""
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.font.name = 'Times New Roman'
    run.font.size = Pt(12)
    run.font.bold = bold
    run.font.italic = italic
    p.alignment = alignment
    if first_line_indent:
        p.paragraph_format.first_line_indent = Inches(0.5)
    set_paragraph_spacing(p)
    return p

def add_correction_note(doc, text):
    """Add a correction note in red italic text."""
    p = doc.add_paragraph()
    run = p.add_run(f'[CORRECCIÓN: {text}]')
    run.font.name = 'Times New Roman'
    run.font.size = Pt(11)
    run.font.italic = True
    run.font.color.rgb = RGBColor(255, 0, 0)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    set_paragraph_spacing(p, space_after=Pt(8))
    return p

def add_page_break(doc):
    doc.add_page_break()

def main():
    doc = Document()
    
    # Configure default font
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Times New Roman'
    font.size = Pt(12)
    
    # Set margins (2.5 cm approx)
    sections = doc.sections[0]
    sections.top_margin = Inches(1)
    sections.bottom_margin = Inches(1)
    sections.left_margin = Inches(1.18)
    sections.right_margin = Inches(1.18)
    
    # PORTADA
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    texts = [
        'REPÚBLICA BOLIVARIANA DE VENEZUELA',
        'MINISTERIO DEL PODER POPULAR PARA LA EDUCACIÓN',
        'UNIVERSIDAD NACIONAL EXPERIMENTAL SIMÓN RODRÍGUEZ',
        'NÚCLEO PALO VERDE — COORDINACIÓN PNF FISIOTERAPIA'
    ]
    for i, t in enumerate(texts):
        run = p.add_run(t)
        run.font.name = 'Times New Roman'
        run.font.size = Pt(12)
        run.font.bold = True
        if i < len(texts) - 1:
            p.add_run('\n')
    
    doc.add_paragraph()
    
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('CAPÍTULO II')
    run.font.name = 'Times New Roman'
    run.font.size = Pt(14)
    run.font.bold = True
    
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('FUNDAMENTACIÓN TEÓRICA')
    run.font.name = 'Times New Roman'
    run.font.size = Pt(14)
    run.font.bold = True
    
    doc.add_paragraph()
    
    add_paragraph_custom(doc, 'Proyecto: Intervención fisioterapéutica y ergonómica para disminuir la sobrecarga biomecánica y preservar la autonomía funcional en mujeres adultas mayores de la comunidad Mario Briceño Iragorry.', bold=True, first_line_indent=False)
    
    doc.add_paragraph()
    
    add_paragraph_custom(doc, 'Este capítulo presenta los antecedentes de la investigación, las bases teóricas, las bases conceptuales y la fundamentación legal que sustentan el proyecto. El estudio se orienta a identificar los factores de riesgo ergonómico presentes en las actividades domésticas y a aplicar estrategias de higiene postural, reeducación postural y ejercicio terapéutico en mujeres adultas mayores de la comunidad Mario Briceño Iragorry, ubicada en la parroquia Sucre, municipio Libertador del estado Caracas.')
    
    add_page_break(doc)
    
    # ANTECEDENTES
    add_heading_custom(doc, 'Antecedentes de la Investigación', level=1)
    add_paragraph_custom(doc, 'Los antecedentes constituyen investigaciones previas que permiten comprender el problema, comparar resultados y orientar la propuesta de intervención. En este proyecto se consideró un antecedente nacional y dos antecedentes internacionales relacionados con la lumbalgia, la ergonomía, la actividad física, la movilidad y la autonomía funcional en personas adultas mayores.')
    
    add_heading_custom(doc, 'Antecedente nacional', level=2)
    add_paragraph_custom(doc, 'Aguilera, A. y Herrera, A. (2013). Lumbalgía: una dolencia muy popular y a la vez desconocida. Revista Comunidad y Salud, 11(2).', bold=True)
    add_paragraph_custom(doc, 'Objetivo: Analizar la lumbalgia desde una perspectiva clínica, etiológica y terapéutica, con énfasis en sus causas, clasificación, tratamiento y prevención.')
    add_paragraph_custom(doc, 'Metodología: Fue una investigación de tipo documental y revisión bibliográfica. Las autoras revisaron artículos científicos publicados entre los años 1995 y 2011 en idiomas inglés, francés y castellano, incluyendo trabajos originales y de revisión relacionados con la lumbalgia.')
    add_paragraph_custom(doc, 'Población estudiada: La investigación no trabajó directamente con una población experimental; su objeto de estudio fue la lumbalgia como afección musculoesquelética frecuente en la población general, especialmente en personas adultas y adultas mayores.')
    add_paragraph_custom(doc, 'Resultados: Las autoras señalaron que la lumbalgia puede ser discapacitante y que su tratamiento puede incluir medidas farmacológicas, cirugía y fisiatría. Destacaron que la actividad física, los ejercicios de fortalecimiento y la fisioterapia activa pueden contribuir al alivio del dolor y a la recuperación del movimiento y la fuerza de la zona lumbar.')
    add_paragraph_custom(doc, 'Vinculación con el proyecto: Este antecedente se relaciona directamente con la investigación porque en la comunidad Mario Briceño Iragorry se identificaron molestias lumbares, rigidez articular y limitaciones de movilidad asociadas a posturas viciosas, manejo manual de cargas y movimientos repetitivos. Asimismo, respalda la aplicación de ejercicios terapéuticos, reeducación postural y estrategias de higiene postural como medidas preventivas y rehabilitadoras.')
    
    add_heading_custom(doc, 'Antecedente internacional 1', level=2)
    add_paragraph_custom(doc, 'Proyecto Universidad del Adulto Mayor (2024). Eficacia del proyecto envejecimiento activo: la prevención como base de la salud del adulto mayor en el mantenimiento de su independencia funcional. MasVita, 6(4), Ecuador.', bold=True)
    add_paragraph_custom(doc, 'Objetivo: Establecer la eficacia de un proyecto de envejecimiento activo, en modalidad presencial y virtual, para el mantenimiento de la autonomía e independencia funcional de personas adultas mayores entre 60 y 90 años.')
    add_paragraph_custom(doc, 'Metodología: Se realizó un estudio descriptivo, comparativo, longitudinal y observacional, con una muestra no probabilística de 119 adultos mayores de la ciudad de Quito, Ecuador. La información fue recolectada mediante evaluaciones aplicadas durante los períodos 2022-2023 y 2023-2024, considerando actividades de la vida diaria, funcionamiento cognitivo, afectivo, movilidad y equilibrio.')
    add_paragraph_custom(doc, 'Población estudiada: Adultos mayores de 60 a 90 años, residentes en barrios del noroeste de Quito y participantes del Proyecto Universidad del Adulto Mayor.')
    add_paragraph_custom(doc, 'Resultados: Los resultados evidenciaron que los talleres físicos, cognitivos y emocionales contribuyeron al mantenimiento de la movilidad, el equilibrio y la independencia funcional. En la modalidad presencial, el 78,72% de los participantes mantuvo la movilidad y el equilibrio en el período 2022-2023; en la modalidad virtual, el porcentaje fue de 76,67%. Además, el 80,90% de los usuarios presenciales y el 83,33% de los virtuales mantuvieron sus capacidades para ejecutar actividades de la vida diaria.')
    add_paragraph_custom(doc, 'Vinculación con el proyecto: Este antecedente sustenta la importancia de las intervenciones comunitarias de envejecimiento activo para conservar la movilidad, el equilibrio y la autonomía funcional. Se vincula con la propuesta de talleres de higiene postural, ejercicios de bajo impacto, fortalecimiento del core y flexibilización articular dirigidos a las mujeres adultas mayores de la comunidad Mario Briceño Iragorry.')
    
    add_heading_custom(doc, 'Antecedente internacional 2', level=2)
    add_paragraph_custom(doc, 'Yarce, J. y otros (2023). Relación de factores sociodemográficos y antropométricos con estilos de vida y capacidad funcional en personas mayores de Popayán, Cauca, Colombia.', bold=True)
    add_paragraph_custom(doc, 'Objetivo: Identificar la relación entre los estilos de vida y la capacidad funcional en personas adultas mayores que asisten a los Centros Vida de la ciudad de Popayán, Cauca.')
    add_paragraph_custom(doc, 'Metodología: Fue un estudio cuantitativo, descriptivo y correlacional. Se aplicaron instrumentos para valorar estilos de vida, actividad física, capacidad funcional, agilidad y equilibrio dinámico en personas mayores de 60 años que participaron voluntariamente en las actividades de los Centros Vida.')
    add_paragraph_custom(doc, 'Población estudiada: Personas adultas mayores de 60 años o más, usuarios de los Centros Vida, Casa del Abuelo Norte y Casa del Abuelo Sur de Popayán, Cauca, Colombia.')
    add_paragraph_custom(doc, 'Resultados: El estudio evidenció que los estilos de vida y la participación social influyen positivamente en la capacidad funcional. Se encontró una relación significativa entre mayor actividad física, mejor capacidad funcional, mayor agilidad y mejor equilibrio dinámico. También se destacó que la inactividad y el aislamiento social pueden favorecer la pérdida de funcionalidad y afectar el bienestar emocional del adulto mayor.')
    add_paragraph_custom(doc, 'Vinculación con el proyecto: Este antecedente se relaciona con la investigación porque demuestra que la actividad física regular, la participación social y los hábitos saludables favorecen la autonomía funcional. Por ello, el proyecto propone un programa fisioterapéutico y ergonómico que promueva el movimiento seguro, la educación postural y la participación comunitaria de las mujeres adultas mayores.')
    
    add_page_break(doc)
    
    # BASES TEÓRICAS
    add_heading_custom(doc, 'Bases Teóricas', level=1)
    
    add_heading_custom(doc, 'Biomecánica del envejecimiento', level=2)
    add_paragraph_custom(doc, 'La biomecánica del envejecimiento estudia los cambios físicos que ocurren en el cuerpo con el paso de los años y su influencia sobre el movimiento. En las personas adultas mayores se produce una disminución progresiva de la masa y la fuerza muscular, conocida como sarcopenia, así como reducción de la elasticidad de los tejidos, menor amplitud articular y disminución del equilibrio (OMS, 2022).')
    add_paragraph_custom(doc, 'Estos cambios hacen que las tareas domésticas, como levantar baldes de agua, cargar bolsas, lavar platos, limpiar pisos o alcanzar objetos ubicados en lugares altos, representen un mayor riesgo de sobrecarga muscular, dolor articular y lesiones. En las mujeres adultas mayores, la combinación entre debilidad muscular, malas posturas y manejo incorrecto de cargas puede acelerar el deterioro funcional.')
    add_paragraph_custom(doc, 'La sarcopenia se caracteriza por la pérdida de masa muscular esquelética, fuerza y rendimiento físico, lo que incrementa el riesgo de caídas, fracturas y dependencia funcional (Hurst et al., 2022). Asimismo, los cambios en los tejidos conectivos, como la disminución de la elasticidad del colágeno y el desgaste articular, reducen la capacidad de amortiguar cargas y mantener posturas estables durante las actividades cotidianas. La alteración del equilibrio y la propiocepción, junto con la reducción de la densidad ósea, convierten a las mujeres adultas mayores en un grupo particularmente vulnerable ante las exigencias biomecánicas del trabajo doméstico (Pérez Ortiz, 2020).')
    
    add_heading_custom(doc, 'Ergonomía en el trabajo doméstico', level=2)
    add_paragraph_custom(doc, 'La ergonomía es la ciencia que busca adaptar las tareas, los objetos, los espacios y las condiciones de trabajo a las capacidades y necesidades de la persona. En el ámbito doméstico, la ergonomía permite identificar posturas forzadas, movimientos repetitivos, cargas asimétricas, flexiones lumbares excesivas y alcances por encima de la altura de los hombros (Vera Romero y Rosende Domínguez, 2007).')
    add_paragraph_custom(doc, 'La aplicación de principios ergonómicos en el hogar contribuye a disminuir el riesgo de lumbalgia, tendinitis, molestias cervicales, dolor de hombros y muñecas. Algunas estrategias incluyen distribuir la carga en ambos brazos, acercar los objetos al cuerpo, flexionar las rodillas en lugar de la columna, utilizar superficies de trabajo a una altura adecuada y realizar pausas durante las actividades (Pérez Ortiz, 2020).')
    add_paragraph_custom(doc, 'En el contexto de las mujeres adultas mayores, la adaptación ergonómica del entorno doméstico resulta fundamental para preservar la autonomía funcional y prevenir lesiones. La organización de los espacios, la altura de los muebles, el peso y diseño de los utensilios, así como la distribución del tiempo de las tareas, influyen directamente en la carga biomecánica soportada por el cuerpo. La OMS (2022) señala que un envejecimiento saludable requiere mantener la capacidad funcional, lo cual puede favorecerse mediante entornos domésticos seguros y adaptados a las necesidades de las personas mayores.')
    
    add_heading_custom(doc, 'Higiene postural', level=2)
    add_paragraph_custom(doc, 'La higiene postural comprende un conjunto de normas y recomendaciones destinadas a mantener una alineación corporal adecuada durante el reposo, la marcha, la manipulación de objetos y la realización de actividades cotidianas. Su finalidad es disminuir la sobrecarga de la columna vertebral, las articulaciones, los músculos y los tendones.')
    add_paragraph_custom(doc, 'En el proyecto, la higiene postural se aplicará mediante la enseñanza de técnicas para levantar cargas, transportar objetos, lavar platos, barrer, trapear y realizar movimientos de alcance. Se promoverá la flexión de rodillas, la estabilidad del tronco, la distribución simétrica de las cargas y la evitación de giros bruscos de la columna (Pérez, 2020).')
    
    add_heading_custom(doc, 'Sobrecarga biomecánica y lesiones musculoesqueléticas', level=2)
    add_paragraph_custom(doc, 'La sobrecarga biomecánica ocurre cuando los músculos, tendones, ligamentos, articulaciones o discos intervertebrales reciben fuerzas, repeticiones o posturas que superan su capacidad de resistencia. Esta situación puede producir dolor, inflamación, rigidez, fatiga muscular, tendinopatías y alteraciones de la columna lumbar (Pérez, 2020).')
    add_paragraph_custom(doc, 'Las posturas viciosas, los movimientos repetitivos y el manejo manual inadecuado de cargas pueden contribuir a la aparición de lumbalgia, molestias en hombros y muñecas, así como a la progresión de alteraciones articulares. La fisioterapia preventiva busca interrumpir este proceso mediante educación, corrección postural, ejercicio terapéutico y adaptación de las actividades.')
    
    add_heading_custom(doc, 'Fisioterapia preventiva comunitaria', level=2)
    add_paragraph_custom(doc, 'La fisioterapia preventiva comunitaria es un conjunto de acciones dirigidas a evitar, reducir o retardar las alteraciones funcionales antes de que se conviertan en discapacidad. Incluye la promoción de la salud, la educación postural, la ergonomía, el ejercicio terapéutico y la orientación sobre autocuidado.')
    add_paragraph_custom(doc, 'En el contexto de las mujeres adultas mayores, la fisioterapia comunitaria puede contribuir a mejorar la movilidad, disminuir el dolor, fortalecer la musculatura del core, conservar el equilibrio y favorecer la realización independiente de las actividades de la vida diaria (Dummer et al., 2025).')
    
    add_page_break(doc)
    
    # BASES CONCEPTUALES - GLOSARIO
    add_heading_custom(doc, 'Bases Conceptuales - Glosario', level=1)
    
    definitions = [
        ('Adulto mayor', 'persona que ha alcanzado una etapa avanzada del ciclo vital, generalmente a partir de los 60 años, con necesidades específicas de salud, protección social, participación y cuidado integral (OMS, 2022).'),
        ('Movilidad', 'capacidad del cuerpo para desplazarse y realizar movimientos con independencia, amplitud, control y seguridad.'),
        ('Capacidad funcional', 'posibilidad de realizar actividades básicas e instrumentales de la vida diaria de forma autónoma, segura y eficiente.'),
        ('Autonomía funcional', 'capacidad de la persona para realizar por sí misma actividades cotidianas, tales como vestirse, asearse, cocinar, limpiar, desplazarse y manipular objetos.'),
        ('Postura', 'posición relativa de las diferentes partes del cuerpo durante el reposo o el movimiento.'),
        ('Mala higiene postural', 'adopción habitual de posiciones o movimientos que generan carga excesiva, desequilibrio o lesión en la columna, las articulaciones y los músculos.'),
        ('Ergonomía', 'ciencia que estudia la adaptación del trabajo, los objetos y el ambiente a las características, capacidades y limitaciones de la persona.'),
        ('Ergonomía doméstica', 'aplicación de principios ergonómicos en las actividades realizadas dentro del hogar, con el propósito de prevenir lesiones y facilitar las tareas cotidianas.'),
        ('Manejo manual de cargas', 'traslado, levantamiento, empuje, arrastre o descenso de objetos utilizando el cuerpo, especialmente brazos, espalda y piernas.'),
        ('Carga asimétrica', 'distribución desigual del peso en el cuerpo, por ejemplo, al cargar un balde o una bolsa solamente con un brazo.'),
        ('Flexión lumbar', 'inclinación hacia adelante de la zona baja de la columna vertebral; cuando es repetitiva, brusca o mantenida puede aumentar el riesgo de dolor y lesión.'),
        ('Movimiento repetitivo', 'ejecución continua de un mismo gesto o acción, como lavar platos, limpiar superficies, doblar ropa o barrer.'),
        ('Postura forzada', 'posición corporal que exige mantener articulaciones, músculos o columna en una situación incómoda o alejada de la alineación natural.'),
        ('Sobrecarga biomecánica', 'aplicación de fuerzas físicas que superan la capacidad de resistencia de los tejidos musculares, articulares o ligamentarios.'),
        ('Core', 'conjunto de músculos abdominales, lumbares, pélvicos y profundos de la espalda que estabilizan el tronco y favorecen el control postural.'),
        ('Fortalecimiento muscular', 'programa de ejercicios destinado a aumentar la fuerza, resistencia y estabilidad de los músculos.'),
        ('Flexibilización articular', 'ejercicios orientados a conservar o mejorar el rango de movimiento de las articulaciones.'),
        ('Lumbalgia', 'dolor localizado en la región lumbar o baja de la espalda, que puede relacionarse con malas posturas, debilidad muscular, manejo incorrecto de cargas o alteraciones de la columna.'),
        ('Sarcopenia', 'pérdida progresiva de masa y fuerza muscular asociada al envejecimiento, que disminuye la capacidad para realizar actividades de la vida diaria.'),
        ('Dolor musculoesquelético', 'molestia originada en músculos, tendones, ligamentos, articulaciones o estructuras óseas.'),
        ('Escala Visual Analógica del Dolor (EVA)', 'instrumento que permite que la persona califique la intensidad de su dolor, generalmente en una escala de 0 a 10.'),
        ('Calidad de vida', 'percepción de bienestar físico, mental, social y ambiental que tiene una persona en relación con su vida cotidiana.'),
    ]
    
    for term, definition in definitions:
        p = doc.add_paragraph()
        p.paragraph_format.first_line_indent = Inches(0.5)
        run1 = p.add_run(f'{term}: ')
        run1.font.name = 'Times New Roman'
        run1.font.size = Pt(12)
        run1.font.bold = True
        run2 = p.add_run(definition)
        run2.font.name = 'Times New Roman'
        run2.font.size = Pt(12)
        set_paragraph_spacing(p)
    
    add_page_break(doc)
    
    # FUNDAMENTACIÓN LEGAL
    add_heading_custom(doc, 'Fundamentación Legal', level=1)
    add_paragraph_custom(doc, 'La fundamentación legal del proyecto se sustenta en normas constitucionales y legales venezolanas que protegen el derecho a la salud, la atención integral de las personas adultas mayores, la prevención de enfermedades y el ejercicio profesional de la fisioterapia.')
    
    add_heading_custom(doc, 'Objetivos del Proyecto', level=2)
    add_paragraph_custom(doc, 'El proyecto se orienta hacia la evaluación y mitigación de los factores de riesgo ergonómico y la sobrecarga biomecánica asociados a las actividades del hogar en mujeres adultas mayores de la comunidad Mario Briceño Iragorry. A continuación, se presentan el objetivo general y los objetivos específicos que guían la intervención.')
    
    add_heading_custom(doc, 'Objetivo General', level=3)
    add_paragraph_custom(doc, 'Evaluar y mitigar la incidencia de los factores de riesgo ergonómico y la sobrecarga biomecánica asociados a las actividades del hogar sobre el deterioro funcional y las lesiones osteomusculares en las mujeres adultas mayores de la comunidad Mario Briceño Iragorry.')
    
    add_heading_custom(doc, 'Objetivos Específicos', level=3)
    objs = [
        'Identificar los hábitos posturales y las exigencias mecánicas en el manejo de cargas que ejecutan las mujeres adultas mayores en sus tareas domésticas.',
        'Diagnosticar las afecciones osteomusculares (lumbalgias, hernias discales, articulaciones en hombros y muñecas) originadas por la sobrecarga y el envejecimiento fisiológico.',
        'Diseñar e implementar un programa fisioterapéutico y ergonómico centrado en la reeducación postural, fortalecimiento muscular y la simplificación de tareas para preservar la autonomía funcional de la población estudiada.'
    ]
    for i, obj in enumerate(objs, 1):
        p = doc.add_paragraph(style='List Number')
        run = p.add_run(obj)
        run.font.name = 'Times New Roman'
        run.font.size = Pt(12)
        p.paragraph_format.left_indent = Inches(0.5)
        set_paragraph_spacing(p)
    
    add_heading_custom(doc, 'Constitución de la República Bolivariana de Venezuela', level=2)
    add_paragraph_custom(doc, 'Artículo 80. Establece que el Estado garantizará a los ancianos y ancianas el pleno ejercicio de sus derechos y garantías, reconociendo su dignidad, autonomía y participación en la sociedad. Se relaciona con el proyecto porque las intervenciones fisioterapéuticas y ergonómicas buscan preservar la independencia funcional y mejorar la calidad de vida de las mujeres adultas mayores.')
    add_paragraph_custom(doc, 'Artículo 83. Reconoce la salud como un derecho social fundamental y una obligación del Estado, vinculada al derecho a la vida. El proyecto se vincula con este artículo porque promueve la prevención de lesiones, la educación en salud y el acceso a acciones comunitarias de bienestar físico.')
    add_paragraph_custom(doc, 'Artículo 86. Establece el derecho a la seguridad social como servicio público de carácter no lucrativo, que garantiza la salud, la protección familiar y las condiciones necesarias para una vida digna. Esta norma respalda la atención integral y preventiva de las personas adultas mayores.')
    
    add_heading_custom(doc, 'Ley Orgánica de Salud', level=2)
    add_paragraph_custom(doc, 'Artículo 1. Tiene por finalidad efectivizar el derecho universal a la salud y se rige por principios de equidad, integralidad, solidaridad, universalidad, participación y calidad. El proyecto se vincula porque desarrolla una intervención comunitaria orientada a la prevención, promoción de la salud y bienestar de las participantes.')
    add_paragraph_custom(doc, 'Artículo 3. Define la salud como un estado completo de bienestar físico, mental y social, y no solamente como ausencia de enfermedad. Por ello, el proyecto no solo atiende el dolor lumbar o articular, sino también la movilidad, la autonomía, la participación social y el bienestar emocional de las mujeres adultas mayores.')
    add_paragraph_custom(doc, 'Artículo 6. Establece que el Ministerio de Salud debe diseñar e implementar programas de atención integral y de calidad durante todas las etapas de la vida. La propuesta de talleres, ejercicios y orientación ergonómica se corresponde con este mandato.')
    add_paragraph_custom(doc, 'Artículo 7. Reconoce el derecho de toda persona al acceso universal, equitativo, permanente, oportuno y de calidad a acciones y servicios de salud, con atención preferente a grupos vulnerables. Las mujeres adultas mayores con dolor, limitaciones de movilidad o riesgo de dependencia funcional requieren atención prioritaria.')
    
    add_heading_custom(doc, 'Ley del Ejercicio de la Fisioterapia', level=2)
    add_paragraph_custom(doc, 'Artículo 1. Establece como objeto regular el ejercicio de la profesión de fisioterapia y las normas de protección y supervisión de su ejercicio. El proyecto debe ser desarrollado y supervisado por personal formado en fisioterapia.')
    add_paragraph_custom(doc, 'Artículo 2. Define la fisioterapia como una profesión del área de la salud, de libre ejercicio y con formación universitaria. Esto justifica la participación de estudiantes y profesionales del PNF en Fisioterapia en la comunidad.')
    add_paragraph_custom(doc, 'Artículo 3. Reconoce que el fisioterapeuta es la persona autorizada por el Estado para ejercer la profesión mediante un título universitario. Las actividades de evaluación, educación postural y ejercicio terapéutico deben realizarse bajo criterios profesionales.')
    add_paragraph_custom(doc, 'Artículo 4. Establece principios como el respeto a la vida y dignidad humana, humanismo, igualdad, equidad, solidaridad, participación, respeto a la voluntad del paciente y corresponsabilidad. Estos principios orientan la relación con las mujeres adultas mayores durante la intervención.')
    
    add_heading_custom(doc, 'Ley Orgánica para la Atención y Desarrollo Integral de las Personas Adultas Mayores', level=2)
    add_paragraph_custom(doc, 'Artículo 17. Reconoce el derecho de todas las personas adultas mayores a la protección en materia de salud y establece que el Estado debe garantizar atención médica integral, promoción de la salud, prevención, atención y rehabilitación. Este artículo se relaciona directamente con la propuesta de talleres, ejercicios terapéuticos y educación ergonómica.')
    add_paragraph_custom(doc, 'Artículo 17, numeral 3. Garantiza la participación del equipo de salud integral en actividades sociales y comunitarias para promover la salud. El proyecto cumple este mandato al llevar la fisioterapia preventiva a la comunidad Mario Briceño Iragorry.')
    add_paragraph_custom(doc, 'Artículo 17, numeral 5. Promueve actividades educativas, sociales, recreativas y deportivas que fomenten la salud y el bienestar de las personas adultas mayores. Los talleres de higiene postural y los ejercicios de bajo impacto se corresponden con este artículo.')
    
    add_heading_custom(doc, 'Ley de Servicios Sociales', level=2)
    add_paragraph_custom(doc, 'La Ley de Servicios Sociales tiene por objeto definir y regular el régimen prestacional de servicios sociales al adulto mayor y otras categorías de personas. Se relaciona con el proyecto porque las adultas mayores que presentan dolor, limitaciones de movilidad o dependencia funcional requieren servicios de protección, atención y acompañamiento social. La propuesta puede articularse con consejos comunales, ambulatorios, casas de atención y organizaciones comunitarias.')
    
    add_heading_custom(doc, 'Plan de la Patria', level=2)
    add_paragraph_custom(doc, 'El Plan de la Patria establece lineamientos para garantizar la atención, el cuidado, la inclusión y la vida digna de las personas adultas mayores. Contempla el derecho a la salud, la atención especializada, el acceso a medicinas, la recreación, la cultura y el deporte. El proyecto se vincula con estos lineamientos porque promueve el envejecimiento activo, la actividad física, la prevención de enfermedades y la participación comunitaria, alineándose con el objetivo general de evaluar y mitigar los factores de riesgo ergonómico en la población estudiada.')
    
    add_heading_custom(doc, 'Línea de investigación', level=2)
    add_paragraph_custom(doc, 'El proyecto se vincula con la línea de investigación de salud comunitaria, promoción de la salud y rehabilitación del PNF en Fisioterapia de la Universidad Nacional Experimental Simón Rodríguez. La investigación aborda la prevención de trastornos musculoesqueléticos, la reeducación postural, la ergonomía doméstica y la preservación de la autonomía funcional en mujeres adultas mayores, respondiendo a los objetivos específicos planteados para la intervención.')
    
    add_page_break(doc)
    
    # REFERENCIAS BIBLIOGRÁFICAS
    add_heading_custom(doc, 'Referencias Bibliográficas', level=1)
    refs = [
        'Aguilera, A. y Herrera, A. (2013). Lumbalgía: una dolencia muy popular y a la vez desconocida. Revista Comunidad y Salud, 11(2). Recuperado de: https://ve.scielo.org/scielo.php?script=sci_arttext&pid=S1690-32932013000200010',
        'Asamblea Nacional Constituyente. (1999). Constitución de la República Bolivariana de Venezuela. Gaceta Oficial de la República Bolivariana de Venezuela N.º 36.860.',
        'Asamblea Nacional de la República Bolivariana de Venezuela. (1998). Ley Orgánica de Salud. Gaceta Oficial de la República Bolivariana de Venezuela N.º 36.579.',
        'Asamblea Nacional de la República Bolivariana de Venezuela. (2008). Ley del Ejercicio de la Fisioterapia. Gaceta Oficial de la República Bolivariana de Venezuela N.º 38.985.',
        'Asamblea Nacional de la República Bolivariana de Venezuela. (2011). Ley Orgánica para la Atención y Desarrollo Integral de las Personas Adultas Mayores.',
        'Asamblea Nacional de la República Bolivariana de Venezuela. (2005). Ley de Servicios Sociales.',
        'Dummer, C. H., et al. (2025). Estrategias de fisioterapia comunitaria en la promoción de la autonomía del idoso: una revisión bibliográfica. Revista Fisioterapia & Terapias, 29(146).',
        'Hurst, C., Robinson, S. M., Witham, M. D., Dodds, R. M., Granic, A., Buckland, C., De Biase, S., Finnegan, S., Rochester, L., Skelton, D. A., y Sayer, A. A. (2022). Resistance exercise as a treatment for sarcopenia: Prescription and delivery. Age and Ageing, 51(2), afac003. https://doi.org/10.1093/ageing/afac003',
        'Ministerio del Poder Popular para la Planificación. (2019). Plan de la Patria 2019-2025. Gaceta Oficial Extraordinaria N.º 6.442.',
        'Organización Mundial de la Salud. (2022). Envejecimiento y salud. https://www.who.int/es/news-room/fact-sheets/detail/ageing-and-health',
        'Pérez Ortiz, J. M. (2020). Readaptación y prevención de lesiones Volumen III: Columna, pelvis y neurología. Wanceulen.',
        'Proyecto Universidad del Adulto Mayor. (2024). Eficacia del proyecto envejecimiento activo: la prevención como base de la salud del adulto mayor en el mantenimiento de su independencia funcional. MasVita, 6(4). https://doi.org/10.47606/acven/mv0250',
        'Vera Romero, D., y Rosende Domínguez, S. (2007). Ergonomía doméstica: análisis desde la fisioterapia. eFisioterapia. https://www.efisioterapia.net/articulos/ergonomia-domestica-analisis-la-fisioterapia',
        'Yarce, J. y otros. (2023). Relación de factores sociodemográficos y antropométricos con estilos de vida y capacidad funcional en personas mayores de Popayán, Cauca. SciELO. https://books.scielo.org/id/8w6hn/pdf/yarce-9786287548893-02.pdf',
    ]
    for ref in refs:
        p = doc.add_paragraph()
        p.paragraph_format.first_line_indent = Inches(-0.25)
        p.paragraph_format.left_indent = Inches(0.5)
        p.paragraph_format.space_after = Pt(6)
        run = p.add_run(ref)
        run.font.name = 'Times New Roman'
        run.font.size = Pt(12)
    
    # Save Word document
    docx_path = 'Capitulo_II_Fundamentacion_Teorica_CORREGIDO.docx'
    doc.save(docx_path)
    print(f'Documento Word guardado: {docx_path}')
    
    # Convert to PDF
    pdf_path = 'Capitulo_II_Fundamentacion_Teorica_CORREGIDO.pdf'
    try:
        docx2pdf.convert(docx_path, pdf_path)
        print(f'PDF generado: {pdf_path}')
    except Exception as e:
        print(f'Error al convertir a PDF: {e}')
        print('Se generó solo el archivo .docx.')

if __name__ == '__main__':
    main()
