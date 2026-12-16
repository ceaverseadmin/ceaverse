from django.db import migrations


LOGO_PATHS = {
    "/cea-logo.png": "/logos/cea-logo.png",
    "/eacsc.png": "/logos/eacsc.png",
    "/icpep.png": "/logos/icpep.png",
    "/iecep.jpg": "/logos/iecep.jpg",
    "/pice.jpg": "/logos/pice.jpg",
    "/uapsa.jpg": "/logos/uapsa.jpg",
    "/fyesa.jpg": "/logos/fyesa.jpg",
    "/cornerstone.jpg": "/logos/cornerstone.jpg",
}


def update_logo_paths(apps, schema_editor):
    SubOrganization = apps.get_model("landing", "SubOrganization")
    for org in SubOrganization.objects.filter(logo_url__in=LOGO_PATHS):
        org.logo_url = LOGO_PATHS[org.logo_url]
        org.save(update_fields=["logo_url"])


class Migration(migrations.Migration):

    dependencies = [
        ("landing", "0005_suborganization_facebook_url"),
    ]

    operations = [
        migrations.RunPython(update_logo_paths, migrations.RunPython.noop),
    ]
