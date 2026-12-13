from django.db import migrations


ORGS = [
    ("College of Engineering and Architecture", "/cea-logo.png", 1),
    ("Engineering and Architecture Student Council", "/eacsc.png", 2),
    ("Institute of Computer Engineers of the Philippines", "/icpep.png", 3),
    ("Institute of Electronics Engineers of the Philippines", "/iecep.jpg", 4),
    ("Philippine Institute of Civil Engineers", "/pice.jpg", 5),
    ("United Architects of the Philippines Student Auxiliary", "/uapsa.jpg", 6),
    ("Fourth Year Engineering and Architecture Student Association", "/fyesa.jpg", 7),
    ("The Cornerstone", "/cornerstone.jpg", 8),
]


def seed(apps, schema_editor):
    SubOrganization = apps.get_model("landing", "SubOrganization")
    for name, logo_url, order in ORGS:
        SubOrganization.objects.get_or_create(
            name=name,
            defaults={"logo_url": logo_url, "order": order, "is_active": True},
        )


class Migration(migrations.Migration):

    dependencies = [
        ("landing", "0002_suborganization"),
    ]

    operations = [
        migrations.RunPython(seed, migrations.RunPython.noop),
    ]
